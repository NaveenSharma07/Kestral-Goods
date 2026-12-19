import crypto from 'crypto';
import { db } from '../db/store.ts';
import type { Review } from '../types/index.ts';
import { AppError } from '../utils/errors.ts';
import { productService } from './product.service.ts';

function recomputeProductRating(draft: ReturnType<typeof db.read>, productId: string): void {
  const product = draft.products.find((p) => p.id === productId);
  if (!product) return;
  const reviews = draft.reviews.filter((r) => r.productId === productId);
  product.reviewCount = reviews.length;
  product.avgRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
      : 0;
  product.updatedAt = new Date().toISOString();
}

export const reviewService = {
  listForProduct(productId: string): Review[] {
    return db
      .read()
      .reviews.filter((r) => r.productId === productId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  canUserReview(userId: string, productId: string): { canReview: boolean; existingReview: Review | null; reason?: string } {
    const snapshot = db.read();
    const existingReview =
      snapshot.reviews.find((r) => r.userId === userId && r.productId === productId) ?? null;

    const hasDeliveredPurchase = snapshot.orders.some(
      (o) =>
        o.userId === userId &&
        o.status === 'delivered' &&
        o.items.some((item) => item.productId === productId)
    );

    if (!hasDeliveredPurchase) {
      return {
        canReview: false,
        existingReview,
        reason: 'Only customers with a delivered order containing this product can leave a review.',
      };
    }

    return {
      canReview: true,
      existingReview,
    };
  },

  async create(userId: string, productId: string, input: { rating: number; comment: string }) {
    const review = await db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === productId && !p.isDeleted);
      if (!product) throw new AppError('Product not found', 404);

      const user = draft.users.find((u) => u.id === userId);
      if (!user) throw new AppError('User not found', 404);

      const hasDelivered = draft.orders.some(
        (o) =>
          o.userId === userId &&
          o.status === 'delivered' &&
          o.items.some((item) => item.productId === productId)
      );
      if (!hasDelivered) {
        throw new AppError(
          'You can only review products from orders that have been delivered',
          403
        );
      }

      if (draft.reviews.some((r) => r.userId === userId && r.productId === productId)) {
        throw new AppError('You have already reviewed this product', 409);
      }

      const now = new Date().toISOString();
      const created: Review = {
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        userName: user.name,
        productId,
        rating: input.rating,
        comment: input.comment,
        createdAt: now,
        updatedAt: now,
      };
      draft.reviews.push(created);
      recomputeProductRating(draft, productId);
      return created;
    });

    productService.invalidateCache();
    return review;
  },

  async update(reviewId: string, userId: string, input: { rating: number; comment: string }) {
    const updated = await db.withTransaction((draft) => {
      const review = draft.reviews.find((r) => r.id === reviewId);
      if (!review) throw new AppError('Review not found', 404);
      if (review.userId !== userId) {
        throw new AppError('You can only edit your own reviews', 403);
      }

      review.rating = input.rating;
      review.comment = input.comment;
      review.updatedAt = new Date().toISOString();
      recomputeProductRating(draft, review.productId);
      return review;
    });

    productService.invalidateCache();
    return updated;
  },

  async remove(reviewId: string, userId: string, isAdmin: boolean) {
    await db.withTransaction((draft) => {
      const idx = draft.reviews.findIndex((r) => r.id === reviewId);
      if (idx === -1) throw new AppError('Review not found', 404);
      const review = draft.reviews[idx];
      if (!isAdmin && review.userId !== userId) {
        throw new AppError('You can only delete your own reviews', 403);
      }
      const productId = review.productId;
      draft.reviews.splice(idx, 1);
      recomputeProductRating(draft, productId);
    });

    productService.invalidateCache();
  },
};
