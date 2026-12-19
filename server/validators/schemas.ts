import { z } from 'zod';

const safeUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine((val) => {
    if (val.startsWith('/src/assets/images/') || val.startsWith('/assets/')) return true;
    try {
      const u = new URL(val);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Image URL must be a valid http(s) or local asset path');

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  line1: z.string().trim().min(3, 'Street address is required').max(200),
  line2: z.string().trim().max(200).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State or region is required').max(80),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(24),
  country: z.string().trim().min(2, 'Country is required').max(60).default('US'),
  phone: z.string().trim().max(32).optional().or(z.literal('')),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  guestCart: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
  guestCart: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
      })
    )
    .optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  address: addressSchema.nullable().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export const productQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(12),
});

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(10).max(2500),
  priceCents: z.number().int().min(100, 'Price must be at least $1.00').max(10_000_000),
  categoryId: z.string().trim().min(1),
  images: z.array(safeUrlSchema).min(1).max(4),
  stock: z.number().int().min(0).max(100_000),
  sku: z.string().trim().min(2).max(60),
  featured: z.boolean().optional().default(false),
  specs: z.record(z.string(), z.string()).optional().default({}),
});

export const updateProductSchema = createProductSchema.partial();

export const restockProductSchema = z.object({
  stock: z.number().int().min(0).max(100_000),
});

export const cartItemSchema = z.object({
  productId: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(99),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(99),
});

export const mergeCartSchema = z.object({
  items: z.array(cartItemSchema).max(100),
});

export const createOrderSchema = z.object({
  shippingAddress: addressSchema,
  couponCode: z.string().trim().max(40).optional().nullable(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['shipped', 'delivered', 'cancelled']),
});

export const adminOrdersQuerySchema = z.object({
  status: z.enum(['pending', 'paid', 'shipped', 'delivered', 'cancelled']).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Comment must be at least 5 characters').max(1200),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotalCents: z.number().int().min(0),
});

export const createPaymentIntentSchema = z.object({
  orderId: z.string().trim().min(1),
});

export const confirmTestPaymentSchema = z.object({
  orderId: z.string().trim().min(1),
  cardNumber: z.string().trim().min(12).max(24),
  outcome: z.enum(['succeed', 'fail']).optional().default('succeed'),
});

export const toggleUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const idParamSchema = z.object({
  id: z.string().trim().min(1),
});
