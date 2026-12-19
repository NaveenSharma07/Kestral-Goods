import { Minus, Plus, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { formatMoney } from '../../lib/format';
import { useUIStore } from '../../store/useUIStore';
import { Button, SafeImage } from '../ui';

export function CartDrawer() {
  const open = useUIStore((s) => s.cartDrawerOpen);
  const setOpen = useUIStore((s) => s.setCartDrawerOpen);
  const { cart, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      onClick={() => setOpen(false)}
    >
      <aside
        className="w-full max-w-md h-full bg-white flex flex-col border-l border-[#E4E7EC] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-base font-semibold text-[#111827] font-sans">
            Shopping Bag ({cart.itemCount})
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close shopping bag"
            className="p-1.5 rounded-md text-[#525B69] hover:text-[#111827] hover:bg-[#ECEFF3] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="text-base font-medium text-[#111827] mb-1">Your bag is empty</p>
              <p className="text-sm text-[#525B69] mb-6">
                Explore lighting, audio hardware, and desk objects.
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  setOpen(false);
                  navigate('/products');
                }}
              >
                Browse catalog
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E7EC]">
              {cart.items.map((item) => (
                <li key={item.productId} className="py-4 flex gap-4">
                  <Link
                    to={`/products/${item.slug}`}
                    onClick={() => setOpen(false)}
                    className="w-20 h-20 rounded-md overflow-hidden bg-[#F1F3F5] shrink-0"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      width={80}
                      height={80}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={() => setOpen(false)}
                        className="text-sm font-semibold text-[#111827] hover:underline truncate"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#525B69] hover:text-[#991B1B] p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#525B69] font-mono mt-0.5 tabular-nums">
                      {formatMoney(item.priceCents)}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E4E7EC] rounded-md">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-1.5 text-[#111827] disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-mono tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-1.5 text-[#111827] disabled:opacity-30 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-mono font-medium text-[#111827] tabular-nums">
                        {formatMoney(item.lineTotalCents)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E4E7EC] bg-[#F8F9FA] space-y-3">
            <div className="flex justify-between text-sm text-[#525B69]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-[#111827]">
                {formatMoney(cart.subtotalCents)}
              </span>
            </div>
            <div className="flex justify-between text-sm text-[#525B69]">
              <span>Shipping</span>
              <span className="font-mono tabular-nums text-[#111827]">
                {cart.shippingCents === 0 ? 'Free' : formatMoney(cart.shippingCents)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#111827] pt-2 border-t border-[#E4E7EC]">
              <span>Total</span>
              <span className="font-mono tabular-nums">{formatMoney(cart.totalCents)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setOpen(false);
                  navigate('/cart');
                }}
              >
                View bag
              </Button>
              <Button
                onClick={() => {
                  setOpen(false);
                  navigate('/checkout');
                }}
              >
                Checkout
              </Button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
