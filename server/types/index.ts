export type UserRole = 'customer' | 'admin';

export interface Address {
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  address: Address | null;
  isActive: boolean;
  refreshTokenHash: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<User, 'passwordHash' | 'refreshTokenHash'>;

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  categoryId: string;
  images: string[];
  stock: number;
  sku: string;
  specs: Record<string, string>;
  featured: boolean;
  avgRating: number;
  reviewCount: number;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface Cart {
  userId: string;
  items: CartItem[];
  updatedAt: string;
}

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  image: string;
  priceCents: number; // Price snapshot at checkout time
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  items: OrderItem[];
  shippingAddress: Address;
  subtotalCents: number;
  discountCents: number;
  couponCode: string | null;
  shippingCents: number;
  totalCents: number;
  status: OrderStatus;
  paymentIntentId: string | null;
  paymentMethodSummary: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  userId: string;
  userName: string;
  productId: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number; // percent (1-90) or cents
  minOrderCents: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface WishlistItem {
  userId: string;
  productIds: string[];
  updatedAt: string;
}

export interface ProcessedWebhookEvent {
  eventId: string;
  type: string;
  orderId: string;
  processedAt: string;
}

export interface StoreDatabase {
  users: User[];
  categories: Category[];
  products: Product[];
  carts: Cart[];
  orders: Order[];
  reviews: Review[];
  coupons: Coupon[];
  wishlists: WishlistItem[];
  processedWebhooks: ProcessedWebhookEvent[];
}
