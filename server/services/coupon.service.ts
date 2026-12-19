import { db } from '../db/store.ts';
import type { Coupon } from '../types/index.ts';
import { AppError } from '../utils/errors.ts';
import { calculateDiscountCents, formatCents } from '../utils/money.ts';

export const couponService = {
  listActive(): Coupon[] {
    const now = Date.now();
    return db
      .read()
      .coupons.filter(
        (c) =>
          c.isActive &&
          new Date(c.expiresAt).getTime() > now &&
          c.usedCount < c.usageLimit
      );
  },

  validateForSubtotal(code: string, subtotalCents: number) {
    const normalized = code.trim().toUpperCase();
    const coupon = db.read().coupons.find((c) => c.code.toUpperCase() === normalized);

    if (!coupon || !coupon.isActive) {
      throw new AppError('Coupon code is invalid or inactive', 404);
    }
    if (new Date(coupon.expiresAt).getTime() <= Date.now()) {
      throw new AppError('This coupon code has expired', 400);
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      throw new AppError('This coupon has reached its usage limit', 400);
    }
    if (subtotalCents < coupon.minOrderCents) {
      throw new AppError(
        `Minimum order of ${formatCents(coupon.minOrderCents)} required for ${coupon.code}`,
        400
      );
    }

    const discountCents = calculateDiscountCents(subtotalCents, coupon);
    return {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discountCents,
    };
  },
};
