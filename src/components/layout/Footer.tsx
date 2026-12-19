import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';

export function Footer() {
  const user = useAuthStore((s) => s.user);
  return (
    <footer className="mt-20 border-t border-[#E4E7EC] bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-display text-lg font-semibold text-[#111827]">Kestrel Goods</p>
            <p className="mt-2 text-sm text-[#525B69] leading-relaxed">
              Architectural lighting, desktop audio hardware, and machined studio objects built for calm, durable workspaces.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827] mb-3">Catalog</p>
            <ul className="space-y-2 text-sm text-[#525B69]">
              <li><Link to="/products" className="hover:text-[#111827]">All Products</Link></li>
              <li><Link to="/products?category=lighting" className="hover:text-[#111827]">Lighting</Link></li>
              <li><Link to="/products?category=audio" className="hover:text-[#111827]">Audio</Link></li>
              <li><Link to="/products?category=desk-objects" className="hover:text-[#111827]">Desk Objects</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827] mb-3">Account</p>
            <ul className="space-y-2 text-sm text-[#525B69]">
              <li><Link to="/cart" className="hover:text-[#111827]">Shopping Bag</Link></li>
              <li><Link to="/wishlist" className="hover:text-[#111827]">Wishlist</Link></li>
              <li><Link to="/orders" className="hover:text-[#111827]">Order History</Link></li>
              <li>
                <Link to={user ? '/profile' : '/login'} className="hover:text-[#111827]">
                  {user ? 'Profile & Password' : 'Sign in / Register'}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#111827] mb-3">Reference</p>
            <ul className="space-y-2 text-sm text-[#525B69]">
              <li><Link to="/api-docs" className="hover:text-[#111827]">OpenAPI &amp; Schema Docs</Link></li>
              {user?.role === 'admin' && (
                <li><Link to="/admin" className="hover:text-[#111827]">Admin Console</Link></li>
              )}
              <li className="text-xs text-[#525B69] pt-1">
                Free shipping on orders over $150.00
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-[#E4E7EC] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#525B69]">
          <p>© {new Date().getFullYear()} Kestrel Goods. Test-mode commerce store.</p>
          <p>Sample codes: SAVE10 · FLAT25 · WELCOME15</p>
        </div>
      </div>
    </footer>
  );
}
