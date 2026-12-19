import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { bootstrapSession } from './lib/api';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { AdminRoute, ProtectedRoute } from './components/layout/Guards';
import { Skeleton } from './components/ui';

// Lazy-loaded route chunks for lean initial bundle
const HomePage = lazy(() => import('./features/home/HomePage'));
const ProductListPage = lazy(() => import('./features/products/ProductListPage'));
const ProductDetailPage = lazy(() => import('./features/products/ProductDetailPage'));
const CartPage = lazy(() => import('./features/cart/CartPage'));
const CheckoutPage = lazy(() => import('./features/checkout/CheckoutPage'));
const OrderSuccessPage = lazy(() => import('./features/orders/OrderSuccessPage'));
const OrderHistoryPage = lazy(() => import('./features/orders/OrderHistoryPage'));
const OrderDetailPage = lazy(() => import('./features/orders/OrderDetailPage'));
const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const RegisterPage = lazy(() => import('./features/auth/RegisterPage'));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage'));
const WishlistPage = lazy(() => import('./features/wishlist/WishlistPage'));
const AdminLayout = lazy(() => import('./features/admin/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./features/admin/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('./features/admin/AdminProductsPage'));
const AdminOrdersPage = lazy(() => import('./features/admin/AdminOrdersPage'));
const AdminUsersPage = lazy(() => import('./features/admin/AdminUsersPage'));
const ApiDocsPage = lazy(() => import('./features/docs/ApiDocsPage'));

function PageFallback() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Skeleton className="aspect-[4/3] w-full" />
        <Skeleton className="aspect-[4/3] w-full" />
        <Skeleton className="aspect-[4/3] w-full" />
      </div>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    bootstrapSession();
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111827]">
        <Header />
        <main className="flex-1">
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductListPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/api-docs" element={<ApiDocsPage />} />

              {/* Authenticated customer routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/orders" element={<OrderHistoryPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/orders/:id/status" element={<OrderSuccessPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
              </Route>

              {/* Admin-only routes */}
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
        <CartDrawer />
      </div>
    </BrowserRouter>
  );
}
