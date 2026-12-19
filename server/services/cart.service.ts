import { db } from '../db/store.ts';
import type { CartItem } from '../types/index.ts';
import { AppError } from '../utils/errors.ts';
import { calculateShippingCents } from '../utils/money.ts';

function buildCartResponse(snapshot: ReturnType<typeof db.read>, userId: string) {
  const cart = snapshot.carts.find((c) => c.userId === userId);
  const rawItems = cart?.items ?? [];

  const items = rawItems
    .map((ci) => {
      const product = snapshot.products.find((p) => p.id === ci.productId && !p.isDeleted);
      if (!product) return null;
      const lineTotalCents = product.priceCents * ci.quantity;
      return {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        image: product.images[0] || '',
        priceCents: product.priceCents,
        stock: product.stock,
        quantity: ci.quantity,
        lineTotalCents,
      };
    })
    .filter((i): i is NonNullable<typeof i> => i !== null);

  const subtotalCents = items.reduce((sum, i) => sum + i.lineTotalCents, 0);
  const shippingCents = calculateShippingCents(subtotalCents);
  const totalCents = subtotalCents + shippingCents;
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    items,
    itemCount,
    subtotalCents,
    shippingCents,
    totalCents,
  };
}

export const cartService = {
  getCart(userId: string) {
    return buildCartResponse(db.read(), userId);
  },

  async addItem(userId: string, productId: string, quantity: number) {
    return db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === productId && !p.isDeleted);
      if (!product) throw new AppError('Product not found', 404);
      if (product.stock <= 0) {
        throw new AppError(`${product.name} is currently out of stock`, 409);
      }

      let cart = draft.carts.find((c) => c.userId === userId);
      if (!cart) {
        cart = { userId, items: [], updatedAt: new Date().toISOString() };
        draft.carts.push(cart);
      }

      const existing = cart.items.find((i) => i.productId === productId);
      const desired = (existing?.quantity ?? 0) + quantity;
      if (desired > product.stock) {
        throw new AppError(
          `Only ${product.stock} unit(s) of ${product.name} available in stock`,
          409
        );
      }

      if (existing) {
        existing.quantity = desired;
      } else {
        cart.items.push({ productId, quantity: desired });
      }
      cart.updatedAt = new Date().toISOString();

      return buildCartResponse(draft, userId);
    });
  },

  async updateItem(userId: string, productId: string, quantity: number) {
    return db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === productId && !p.isDeleted);
      if (!product) throw new AppError('Product not found', 404);
      if (quantity > product.stock) {
        throw new AppError(
          `Only ${product.stock} unit(s) of ${product.name} available in stock`,
          409
        );
      }

      const cart = draft.carts.find((c) => c.userId === userId);
      if (!cart) throw new AppError('Cart is empty', 404);
      const item = cart.items.find((i) => i.productId === productId);
      if (!item) throw new AppError('Item not found in cart', 404);

      item.quantity = quantity;
      cart.updatedAt = new Date().toISOString();

      return buildCartResponse(draft, userId);
    });
  },

  async removeItem(userId: string, productId: string) {
    return db.withTransaction((draft) => {
      const cart = draft.carts.find((c) => c.userId === userId);
      if (cart) {
        cart.items = cart.items.filter((i) => i.productId !== productId);
        cart.updatedAt = new Date().toISOString();
      }
      return buildCartResponse(draft, userId);
    });
  },

  async mergeGuestCart(userId: string, items: CartItem[]) {
    return db.withTransaction((draft) => {
      let cart = draft.carts.find((c) => c.userId === userId);
      if (!cart) {
        cart = { userId, items: [], updatedAt: new Date().toISOString() };
        draft.carts.push(cart);
      }

      for (const incoming of items) {
        const product = draft.products.find((p) => p.id === incoming.productId && !p.isDeleted);
        if (!product || product.stock <= 0) continue;
        const existing = cart.items.find((i) => i.productId === incoming.productId);
        const nextQty = Math.min(product.stock, (existing?.quantity ?? 0) + incoming.quantity);
        if (existing) {
          existing.quantity = nextQty;
        } else if (nextQty > 0) {
          cart.items.push({ productId: incoming.productId, quantity: nextQty });
        }
      }
      cart.updatedAt = new Date().toISOString();
      return buildCartResponse(draft, userId);
    });
  },

  async clear(userId: string) {
    return db.withTransaction((draft) => {
      const cart = draft.carts.find((c) => c.userId === userId);
      if (cart) {
        cart.items = [];
        cart.updatedAt = new Date().toISOString();
      }
      return buildCartResponse(draft, userId);
    });
  },
};
