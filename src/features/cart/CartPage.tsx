import { Minus, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { formatMoney, FREE_SHIPPING_THRESHOLD_CENTS } from '../../lib/format';
import { Button, EmptyState, SafeImage, Skeleton } from '../../components/ui';

export default function CartPage() {
  const { cart, isLoading, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - cart.subtotalCents);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl text-[#111827] mb-8">Shopping bag</h1>

      {cart.items.length === 0 ? (
        <EmptyState
          title="Your bag is empty"
          description="Add lighting, audio hardware, or desk objects to begin checkout."
          action={
            <Button onClick={() => navigate('/products')}>
              Browse catalog
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
            {cart.items.map((item) => (
              <div key={item.productId} className="p-5 flex flex-col sm:flex-row gap-5">
                <Link
                  to={`/products/${item.slug}`}
                  className="w-full sm:w-28 aspect-[4/3] sm:aspect-square rounded-md overflow-hidden bg-[#F1F3F5] shrink-0"
                >
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    width={112}
                    height={112}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        to={`/products/${item.slug}`}
                        className="text-base font-semibold text-[#111827] hover:underline"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-[#525B69] font-mono mt-1">
                        {item.sku} · {formatMoney(item.priceCents)} each
                      </p>
                      <p className="text-xs text-[#525B69] mt-0.5 tabular-nums">
                        {item.stock} available in stock
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="p-2 text-[#525B69] hover:text-[#991B1B] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div className="inline-flex items-center border border-[#E4E7EC] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="px-3 py-2 text-[#111827] disabled:opacity-30 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center text-sm font-mono tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="px-3 py-2 text-[#111827] disabled:opacity-30 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <span className="text-base font-mono font-medium text-[#111827] tabular-nums">
                      {formatMoney(item.lineTotalCents)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111827] font-sans">Order summary</h2>
            {remainingForFreeShipping > 0 ? (
              <p className="text-xs text-[#525B69]">
                Add <span className="font-mono text-[#111827] tabular-nums">{formatMoney(remainingForFreeShipping)}</span> more for free shipping.
              </p>
            ) : (
              <p className="text-xs text-[#166534] font-medium">
                Your order qualifies for free standard shipping.
              </p>
            )}
            <dl className="space-y-2.5 text-sm pt-2 border-t border-[#E4E7EC]">
              <div className="flex justify-between">
                <dt className="text-[#525B69]">Subtotal ({cart.itemCount} items)</dt>
                <dd className="font-mono tabular-nums text-[#111827]">{formatMoney(cart.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#525B69]">Shipping</dt>
                <dd className="font-mono tabular-nums text-[#111827]">
                  {cart.shippingCents === 0 ? 'Free' : formatMoney(cart.shippingCents)}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E4E7EC] text-base font-semibold text-[#111827]">
                <dt>Estimated total</dt>
                <dd className="font-mono tabular-nums">{formatMoney(cart.totalCents)}</dd>
              </div>
            </dl>
            <Button size="lg" className="w-full" onClick={() => navigate('/checkout')}>
              Proceed to checkout
            </Button>
            <p className="text-xs text-center text-[#525B69]">
              Prices are recalculated and verified on the server at checkout.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
