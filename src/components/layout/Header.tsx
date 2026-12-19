import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { useCart } from '../../hooks/useCart';

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const setCartDrawerOpen = useUIStore((s) => s.setCartDrawerOpen);
  const { cart } = useCart();
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'text-[#111827] underline underline-offset-8 decoration-[#1E3A5F] decoration-2'
        : 'text-[#525B69] hover:text-[#111827]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E4E7EC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
        >
          Kestrel
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          <NavLink to="/products" end className={navLinkClass}>
            Shop
          </NavLink>
          <NavLink to="/products?category=lighting" className={() => navLinkClass({ isActive: false })}>
            Lighting
          </NavLink>
          <NavLink to="/products?category=audio" className={() => navLinkClass({ isActive: false })}>
            Audio
          </NavLink>
          <NavLink to="/products?category=desk-objects" className={() => navLinkClass({ isActive: false })}>
            Desk Objects
          </NavLink>
          {user?.role === 'admin' ? (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          ) : user ? (
            <NavLink to="/orders" className={navLinkClass}>
              Orders
            </NavLink>
          ) : (
            <NavLink to="/api-docs" className={navLinkClass}>
              API Docs
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Account link + single primary bag action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <Link
              to="/profile"
              className="hidden sm:inline-flex text-sm font-medium text-[#525B69] hover:text-[#111827] whitespace-nowrap shrink-0 truncate max-w-[120px]"
            >
              {user.name.split(' ')[0]}
            </Link>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex text-sm font-medium text-[#525B69] hover:text-[#111827] whitespace-nowrap shrink-0"
            >
              Sign in
            </Link>
          )}

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#111827] hover:bg-[#1E3A5F] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
            aria-label={`Open shopping bag with ${cart.itemCount} items`}
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span className="tabular-nums">Bag ({cart.itemCount})</span>
          </button>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-[#111827] hover:bg-[#ECEFF3] cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4E7EC] bg-white px-4 py-4 space-y-2">
          {[
            { label: 'Shop All', to: '/products' },
            { label: 'Lighting', to: '/products?category=lighting' },
            { label: 'Audio', to: '/products?category=audio' },
            { label: 'Desk Objects', to: '/products?category=desk-objects' },
            { label: 'Cart', to: '/cart' },
            ...(user
              ? [
                  { label: 'Orders', to: '/orders' },
                  { label: 'Wishlist', to: '/wishlist' },
                  { label: 'Profile', to: '/profile' },
                  ...(user.role === 'admin' ? [{ label: 'Admin Panel', to: '/admin' }] : []),
                ]
              : [
                  { label: 'Sign in', to: '/login' },
                  { label: 'Create account', to: '/register' },
                ]),
            { label: 'API Docs', to: '/api-docs' },
          ].map((item) => (
            <button
              key={item.to}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate(item.to);
              }}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#111827] hover:bg-[#F8F9FA] rounded-lg cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
