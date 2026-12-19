import { FREE_SHIPPING_THRESHOLD_CENTS, STANDARD_SHIPPING_CENTS } from '../config/constants.ts';
import type { Coupon } from '../types/index.ts';

export function calculateShippingCents(subtotalCents: number): number {
  if (subtotalCents <= 0) return 0;
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
}

export function calculateDiscountCents(subtotalCents: number, coupon: Coupon | null): number {
  if (!coupon || subtotalCents <= 0) return 0;
  if (subtotalCents < coupon.minOrderCents) return 0;
  if (coupon.type === 'percent') {
    const raw = Math.floor((subtotalCents * coupon.value) / 100);
    return Math.min(raw, subtotalCents);
  }
  return Math.min(coupon.value, subtotalCents);
}

export function formatCents(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}
