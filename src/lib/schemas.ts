import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const addressFormSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  line1: z.string().min(3, 'Street address is required'),
  line2: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State or region is required'),
  postalCode: z.string().min(3, 'Postal code is required'),
  country: z.string().min(2, 'Country is required'),
  phone: z.string().optional(),
});

export const profileFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  fullName: z.string().min(2, 'Full name is required').or(z.literal('')),
  line1: z.string().optional(),
  line2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  country: z.string().optional(),
  phone: z.string().optional(),
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const reviewFormSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5, 'Please write at least 5 characters').max(1200),
});

export const productFormSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  slug: z.string().optional(),
  sku: z.string().min(2, 'SKU is required'),
  categoryId: z.string().min(1, 'Select a category'),
  priceDollars: z.coerce.number().min(1, 'Price must be at least $1.00'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  imageUrls: z.string().min(1, 'Provide at least one image URL'),
  featured: z.boolean().optional(),
});
