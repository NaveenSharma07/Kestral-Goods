import { db } from '../db/store.ts';
import { AppError } from '../utils/errors.ts';

export const wishlistService = {
  getWishlist(userId: string) {
    const snapshot = db.read();
    const record = snapshot.wishlists.find((w) => w.userId === userId);
    const productIds = record?.productIds ?? [];
    const categoriesById = new Map(snapshot.categories.map((c) => [c.id, c]));
    const products = productIds
      .map((id) => snapshot.products.find((p) => p.id === id && !p.isDeleted))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({
        ...p,
        category: categoriesById.get(p.categoryId) ?? null,
      }));
    return { productIds, products };
  },

  async toggle(userId: string, productId: string) {
    return db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === productId && !p.isDeleted);
      if (!product) throw new AppError('Product not found', 404);

      let record = draft.wishlists.find((w) => w.userId === userId);
      if (!record) {
        record = { userId, productIds: [], updatedAt: new Date().toISOString() };
        draft.wishlists.push(record);
      }

      const exists = record.productIds.includes(productId);
      if (exists) {
        record.productIds = record.productIds.filter((id) => id !== productId);
      } else {
        record.productIds.push(productId);
      }
      record.updatedAt = new Date().toISOString();

      return {
        saved: !exists,
        productIds: record.productIds,
      };
    });
  },
};
