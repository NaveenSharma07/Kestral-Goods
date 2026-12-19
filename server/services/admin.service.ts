import { LOW_STOCK_THRESHOLD } from '../config/constants.ts';
import { db } from '../db/store.ts';
import type { OrderStatus } from '../types/index.ts';
import { AppError } from '../utils/errors.ts';

export const adminService = {
  getDashboard() {
    const snapshot = db.read();
    const revenueOrders = snapshot.orders.filter(
      (o) => o.status === 'paid' || o.status === 'shipped' || o.status === 'delivered'
    );

    const totalRevenueCents = revenueOrders.reduce((sum, o) => sum + o.totalCents, 0);

    const todayStr = new Date().toISOString().slice(0, 10);
    const ordersToday = snapshot.orders.filter(
      (o) => o.createdAt.slice(0, 10) === todayStr && o.status !== 'cancelled'
    ).length;

    const totalOrders = snapshot.orders.length;
    const totalCustomers = snapshot.users.filter((u) => u.role === 'customer').length;

    // Top 5 selling products from paid/shipped/delivered orders
    const salesMap = new Map<
      string,
      { productId: string; name: string; sku: string; unitsSold: number; revenueCents: number }
    >();
    for (const order of revenueOrders) {
      for (const item of order.items) {
        const entry = salesMap.get(item.productId) ?? {
          productId: item.productId,
          name: item.name,
          sku: item.sku,
          unitsSold: 0,
          revenueCents: 0,
        };
        entry.unitsSold += item.quantity;
        entry.revenueCents += item.priceCents * item.quantity;
        salesMap.set(item.productId, entry);
      }
    }
    const topProducts = Array.from(salesMap.values())
      .sort((a, b) => b.revenueCents - a.revenueCents)
      .slice(0, 5);

    // Low stock products (< 5 units)
    const lowStockProducts = snapshot.products
      .filter((p) => !p.isDeleted && p.stock < LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.stock - b.stock)
      .map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        stock: p.stock,
        priceCents: p.priceCents,
      }));

    // 14-day revenue time series for chart
    const dailyMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      dailyMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const order of revenueOrders) {
      const day = order.createdAt.slice(0, 10);
      if (dailyMap.has(day)) {
        dailyMap.set(day, (dailyMap.get(day) ?? 0) + order.totalCents);
      }
    }
    const revenueSeries = Array.from(dailyMap.entries()).map(([date, revenueCents]) => ({
      date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      revenueDollars: Math.round(revenueCents) / 100,
      revenueCents,
    }));

    return {
      totalRevenueCents,
      ordersToday,
      totalOrders,
      totalCustomers,
      topProducts,
      lowStockProducts,
      revenueSeries,
    };
  },

  listOrders(filters: { status?: OrderStatus; fromDate?: string; toDate?: string }) {
    const snapshot = db.read();
    const usersById = new Map(snapshot.users.map((u) => [u.id, u]));

    let orders = [...snapshot.orders];
    if (filters.status) {
      orders = orders.filter((o) => o.status === filters.status);
    }
    if (filters.fromDate) {
      const fromTs = new Date(filters.fromDate).getTime();
      if (!Number.isNaN(fromTs)) {
        orders = orders.filter((o) => new Date(o.createdAt).getTime() >= fromTs);
      }
    }
    if (filters.toDate) {
      const toTs = new Date(`${filters.toDate}T23:59:59.999Z`).getTime();
      if (!Number.isNaN(toTs)) {
        orders = orders.filter((o) => new Date(o.createdAt).getTime() <= toTs);
      }
    }

    return orders
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((o) => {
        const customer = usersById.get(o.userId);
        return {
          ...o,
          customerName: customer?.name ?? 'Deleted user',
          customerEmail: customer?.email ?? '',
        };
      });
  },

  listUsers() {
    const snapshot = db.read();
    return snapshot.users
      .map(({ passwordHash: _ph, refreshTokenHash: _rt, ...safe }) => ({
        ...safe,
        orderCount: snapshot.orders.filter((o) => o.userId === safe.id).length,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async setUserActive(targetUserId: string, adminId: string, isActive: boolean) {
    if (targetUserId === adminId && !isActive) {
      throw new AppError('Administrators cannot deactivate their own account', 400);
    }
    return db.withTransaction((draft) => {
      const user = draft.users.find((u) => u.id === targetUserId);
      if (!user) throw new AppError('User not found', 404);
      user.isActive = isActive;
      if (!isActive) {
        user.refreshTokenHash = null;
      }
      user.updatedAt = new Date().toISOString();
      const { passwordHash: _ph, refreshTokenHash: _rt, ...safe } = user;
      return safe;
    });
  },
};
