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
  role: UserRole;
  address: Address | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  orderCount?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  productCount?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  categoryId: string;
  category?: Category | null;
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

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CartItemView {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  image: string;
  priceCents: number;
  stock: number;
  quantity: number;
  lineTotalCents: number;
}

export interface CartSummary {
  items: CartItemView[];
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  image: string;
  priceCents: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName?: string;
  customerEmail?: string;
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
  value: number;
  minOrderCents: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface AdminDashboardData {
  totalRevenueCents: number;
  ordersToday: number;
  totalOrders: number;
  totalCustomers: number;
  topProducts: Array<{
    productId: string;
    name: string;
    sku: string;
    unitsSold: number;
    revenueCents: number;
  }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    stock: number;
    priceCents: number;
  }>;
  revenueSeries: Array<{
    date: string;
    label: string;
    revenueDollars: number;
    revenueCents: number;
  }>;
}
