import crypto from 'crypto';
import { ORDER_EXPIRY_MS } from '../config/constants.ts';
import { db } from '../db/store.ts';
import type { Address, Order, OrderItem, OrderStatus } from '../types/index.ts';
import { AppError } from '../utils/errors.ts';
import { logger } from '../utils/logger.ts';
import { calculateDiscountCents, calculateShippingCents, formatCents } from '../utils/money.ts';
import { productService } from './product.service.ts';

function restoreStock(draft: ReturnType<typeof db.read>, items: OrderItem[]): void {
  for (const item of items) {
    const product = draft.products.find((p) => p.id === item.productId);
    if (product) {
      product.stock += item.quantity;
      product.updatedAt = new Date().toISOString();
    }
  }
}

export const orderService = {
  /**
   * Places an order atomically inside a mutex-serialized transaction.
   * Two concurrent buyers attempting to purchase the last unit will execute strictly
   * sequentially: the first succeeds, and the second receives a 409 Conflict.
   */
  async createFromCart(
    userId: string,
    input: { shippingAddress: Address; couponCode?: string | null }
  ): Promise<Order> {
    const order = await db.withTransaction((draft) => {
      const cart = draft.carts.find((c) => c.userId === userId);
      if (!cart || cart.items.length === 0) {
        throw new AppError('Your cart is empty', 400);
      }

      const orderItems: OrderItem[] = [];
      let subtotalCents = 0;

      // Verify stock and compute prices strictly on the server
      for (const ci of cart.items) {
        const product = draft.products.find((p) => p.id === ci.productId && !p.isDeleted);
        if (!product) {
          throw new AppError('One or more products in your cart are no longer available', 409);
        }
        if (product.stock < ci.quantity) {
          throw new AppError(
            `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${ci.quantity}.`,
            409
          );
        }
        // Snapshot product details & price at checkout time
        orderItems.push({
          productId: product.id,
          name: product.name,
          sku: product.sku,
          image: product.images[0] || '',
          priceCents: product.priceCents,
          quantity: ci.quantity,
        });
        subtotalCents += product.priceCents * ci.quantity;
      }

      // Apply coupon if provided
      let discountCents = 0;
      let appliedCouponCode: string | null = null;
      if (input.couponCode && input.couponCode.trim()) {
        const codeUpper = input.couponCode.trim().toUpperCase();
        const coupon = draft.coupons.find((c) => c.code.toUpperCase() === codeUpper);
        if (!coupon || !coupon.isActive) {
          throw new AppError('Coupon code is invalid or inactive', 400);
        }
        if (new Date(coupon.expiresAt).getTime() <= Date.now()) {
          throw new AppError('Coupon code has expired', 400);
        }
        if (coupon.usedCount >= coupon.usageLimit) {
          throw new AppError('Coupon usage limit reached', 400);
        }
        if (subtotalCents < coupon.minOrderCents) {
          throw new AppError(
            `Minimum order of ${formatCents(coupon.minOrderCents)} required for ${coupon.code}`,
            400
          );
        }
        discountCents = calculateDiscountCents(subtotalCents, coupon);
        appliedCouponCode = coupon.code;
        coupon.usedCount += 1;
      }

      // Deduct stock atomically
      for (const ci of cart.items) {
        const product = draft.products.find((p) => p.id === ci.productId)!;
        product.stock -= ci.quantity;
        product.updatedAt = new Date().toISOString();
      }

      const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
      const shippingCents = calculateShippingCents(discountedSubtotal);
      const totalCents = discountedSubtotal + shippingCents;

      const nextNum = 1001 + draft.orders.length;
      const now = new Date().toISOString();
      const newOrder: Order = {
        id: `ord-${crypto.randomUUID().slice(0, 10)}`,
        orderNumber: `KG-${nextNum}`,
        userId,
        items: orderItems,
        shippingAddress: input.shippingAddress,
        subtotalCents,
        discountCents,
        couponCode: appliedCouponCode,
        shippingCents,
        totalCents,
        status: 'pending',
        paymentIntentId: `pi_${crypto.randomBytes(10).toString('hex')}`,
        paymentMethodSummary: null,
        paidAt: null,
        shippedAt: null,
        deliveredAt: null,
        cancelledAt: null,
        cancelReason: null,
        createdAt: now,
        updatedAt: now,
      };

      draft.orders.push(newOrder);
      // Clear server-side cart
      cart.items = [];
      cart.updatedAt = now;

      return newOrder;
    });

    productService.invalidateCache();
    logger.info('Order placed atomically', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalCents: order.totalCents,
    });
    return order;
  },

  listForUser(userId: string): Order[] {
    return db
      .read()
      .orders.filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getById(orderId: string, requesterId: string, isAdmin: boolean): Order {
    const order = db.read().orders.find((o) => o.id === orderId);
    if (!order) throw new AppError('Order not found', 404);
    if (!isAdmin && order.userId !== requesterId) {
      throw new AppError('You do not have access to this order', 403);
    }
    return order;
  },

  async cancelOrder(
    orderId: string,
    requesterId: string,
    isAdmin: boolean,
    reason?: string
  ): Promise<Order> {
    const updated = await db.withTransaction((draft) => {
      const order = draft.orders.find((o) => o.id === orderId);
      if (!order) throw new AppError('Order not found', 404);
      if (!isAdmin && order.userId !== requesterId) {
        throw new AppError('You do not have permission to cancel this order', 403);
      }

      if (order.status !== 'pending' && order.status !== 'paid') {
        throw new AppError(
          `Orders in "${order.status}" status cannot be cancelled`,
          400
        );
      }

      restoreStock(draft, order.items);
      const now = new Date().toISOString();
      order.status = 'cancelled';
      order.cancelledAt = now;
      order.cancelReason = reason || (isAdmin ? 'Cancelled by administrator' : 'Cancelled by customer');
      order.updatedAt = now;
      return order;
    });

    productService.invalidateCache();
    logger.info('Order cancelled and stock restored', { orderId });
    return updated;
  },

  async updateStatusByAdmin(orderId: string, nextStatus: OrderStatus): Promise<Order> {
    const updated = await db.withTransaction((draft) => {
      const order = draft.orders.find((o) => o.id === orderId);
      if (!order) throw new AppError('Order not found', 404);

      const now = new Date().toISOString();
      if (nextStatus === 'cancelled') {
        if (order.status !== 'pending' && order.status !== 'paid') {
          throw new AppError(`Cannot cancel order in "${order.status}" status`, 400);
        }
        restoreStock(draft, order.items);
        order.status = 'cancelled';
        order.cancelledAt = now;
        order.cancelReason = 'Cancelled by administrator';
      } else if (nextStatus === 'shipped') {
        if (order.status !== 'paid') {
          throw new AppError('Only paid orders can be marked as shipped', 400);
        }
        order.status = 'shipped';
        order.shippedAt = now;
      } else if (nextStatus === 'delivered') {
        if (order.status !== 'shipped') {
          throw new AppError('Only shipped orders can be marked as delivered', 400);
        }
        order.status = 'delivered';
        order.deliveredAt = now;
      } else {
        throw new AppError(`Unsupported status transition to "${nextStatus}"`, 400);
      }

      order.updatedAt = now;
      return order;
    });

    if (nextStatus === 'cancelled') {
      productService.invalidateCache();
    }
    logger.info('Admin updated order status', { orderId, status: nextStatus });
    return updated;
  },

  /**
   * Scheduled task: cancels orders left pending for > 30 minutes and restores stock.
   */
  async expirePendingOrders(): Promise<number> {
    const cutoff = Date.now() - ORDER_EXPIRY_MS;
    const count = await db.withTransaction((draft) => {
      let expired = 0;
      const now = new Date().toISOString();
      for (const order of draft.orders) {
        if (
          order.status === 'pending' &&
          new Date(order.createdAt).getTime() <= cutoff
        ) {
          restoreStock(draft, order.items);
          order.status = 'cancelled';
          order.cancelledAt = now;
          order.cancelReason = 'Automatically cancelled after 30 minutes without payment';
          order.updatedAt = now;
          expired += 1;
        }
      }
      return expired;
    });

    if (count > 0) {
      productService.invalidateCache();
      logger.info('Expired unpaid pending orders and released stock', { count });
    }
    return count;
  },
};
