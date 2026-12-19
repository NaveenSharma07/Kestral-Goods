import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, CreditCard, Lock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { z } from 'zod';
import { CART_QUERY_KEY, useCart } from '../../hooks/useCart';
import { api } from '../../lib/api';
import {
  formatMoney,
  FREE_SHIPPING_THRESHOLD_CENTS,
  getApiErrorMessage,
  STANDARD_SHIPPING_CENTS,
} from '../../lib/format';
import { addressFormSchema } from '../../lib/schemas';
import { useAuthStore } from '../../store/useAuthStore';
import type { Address, Order } from '../../types';
import { Button, EmptyState, InputField, SafeImage } from '../../components/ui';

type AddressValues = z.infer<typeof addressFormSchema>;

export default function CheckoutPage() {
  const user = useAuthStore((s) => s.user);
  const { cart, clearCartLocal } = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [shippingAddress, setShippingAddress] = useState<Address | null>(user?.address ?? null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountCents: number } | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12 / 29');
  const [cvc, setCvc] = useState('424');
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const form = useForm<AddressValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      fullName: user?.address?.fullName ?? user?.name ?? '',
      line1: user?.address?.line1 ?? '',
      line2: user?.address?.line2 ?? '',
      city: user?.address?.city ?? '',
      state: user?.address?.state ?? '',
      postalCode: user?.address?.postalCode ?? '',
      country: user?.address?.country ?? 'US',
      phone: user?.address?.phone ?? '',
    },
  });

  const applyCouponMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await api.post('/coupons/validate', {
        code,
        subtotalCents: cart.subtotalCents,
      });
      return res.data.data as { code: string; discountCents: number };
    },
    onSuccess: (data) => {
      setAppliedCoupon({ code: data.code, discountCents: data.discountCents });
      toast.success(`Coupon ${data.code} applied`);
    },
    onError: (err) => {
      setAppliedCoupon(null);
      toast.error(getApiErrorMessage(err, 'Invalid coupon code'));
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/orders', {
        shippingAddress,
        couponCode: appliedCoupon?.code ?? null,
      });
      return res.data.data as Order;
    },
    onSuccess: (order) => {
      setPlacedOrder(order);
      clearCartLocal();
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setStep(3);
      toast.success(`Order ${order.orderNumber} reserved — complete payment within 30 minutes`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Could not place order'));
    },
  });

  const payMutation = useMutation({
    mutationFn: async (outcome: 'succeed' | 'fail') => {
      const res = await api.post('/payments/confirm-test', {
        orderId: placedOrder!.id,
        cardNumber,
        outcome,
      });
      return res.data.data as {
        status: 'succeeded' | 'failed' | 'already_paid';
        order: Order;
        message?: string;
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (result.status === 'failed') {
        setPaymentError(result.message || 'Payment declined.');
        toast.error('Payment declined in test mode');
        return;
      }
      setPaymentError(null);
      toast.success('Payment confirmed');
      navigate(`/orders/${result.order.id}/status`, { state: { outcome: 'success' } });
    },
    onError: (err) => {
      setPaymentError(getApiErrorMessage(err, 'Payment failed'));
      toast.error(getApiErrorMessage(err, 'Payment failed'));
    },
  });

  if (step !== 3 && cart.items.length === 0) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <EmptyState
          title="Your bag is empty"
          description="Add products before proceeding to checkout."
          action={<Button onClick={() => navigate('/products')}>Browse catalog</Button>}
        />
      </div>
    );
  }

  const discountCents = placedOrder
    ? placedOrder.discountCents
    : appliedCoupon?.discountCents ?? 0;
  const subtotalCents = placedOrder ? placedOrder.subtotalCents : cart.subtotalCents;
  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const shippingCents = placedOrder
    ? placedOrder.shippingCents
    : discountedSubtotal >= FREE_SHIPPING_THRESHOLD_CENTS
    ? 0
    : STANDARD_SHIPPING_CENTS;
  const totalCents = placedOrder ? placedOrder.totalCents : discountedSubtotal + shippingCents;

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl text-[#111827] mb-6">Checkout</h1>

      {/* 3-step indicator */}
      <ol className="flex items-center gap-4 sm:gap-8 mb-10 pb-5 border-b border-[#E4E7EC] text-sm">
        {[
          { num: 1, label: '1. Shipping address' },
          { num: 2, label: '2. Order review' },
          { num: 3, label: '3. Payment' },
        ].map((item) => (
          <li
            key={item.num}
            className={`flex items-center gap-2 font-medium whitespace-nowrap ${
              step === item.num
                ? 'text-[#111827]'
                : step > item.num
                ? 'text-[#166534]'
                : 'text-[#8A94A6]'
            }`}
          >
            {step > item.num && <Check className="w-4 h-4" />}
            <span>{item.label}</span>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          {step === 1 && (
            <form
              onSubmit={form.handleSubmit((values) => {
                setShippingAddress(values);
                setStep(2);
              })}
              className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-5"
            >
              <h2 className="text-lg font-semibold text-[#111827] font-sans">Shipping address</h2>
              <InputField
                label="Full name"
                error={form.formState.errors.fullName?.message}
                {...form.register('fullName')}
              />
              <InputField
                label="Street address"
                error={form.formState.errors.line1?.message}
                {...form.register('line1')}
              />
              <InputField
                label="Apartment, suite, etc. (optional)"
                error={form.formState.errors.line2?.message}
                {...form.register('line2')}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="City"
                  error={form.formState.errors.city?.message}
                  {...form.register('city')}
                />
                <InputField
                  label="State / Region"
                  error={form.formState.errors.state?.message}
                  {...form.register('state')}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="Postal code"
                  error={form.formState.errors.postalCode?.message}
                  {...form.register('postalCode')}
                />
                <InputField
                  label="Country"
                  error={form.formState.errors.country?.message}
                  {...form.register('country')}
                />
              </div>
              <InputField
                label="Phone (optional)"
                error={form.formState.errors.phone?.message}
                {...form.register('phone')}
              />
              <div className="pt-2 flex justify-end">
                <Button type="submit" size="lg">Continue to review</Button>
              </div>
            </form>
          )}

          {step === 2 && shippingAddress && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827] font-sans">Review order</h2>
                  <p className="text-sm text-[#525B69] mt-1">
                    Placing the order locks stock atomically and snapshots today&apos;s prices.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-sm text-[#1E3A5F] underline cursor-pointer shrink-0"
                >
                  Edit address
                </button>
              </div>

              <div className="text-sm text-[#344054] bg-[#F8F9FA] p-4 rounded-lg border border-[#E4E7EC]">
                <p className="font-semibold text-[#111827]">{shippingAddress.fullName}</p>
                <p>{shippingAddress.line1}{shippingAddress.line2 ? `, ${shippingAddress.line2}` : ''}</p>
                <p>{shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}, {shippingAddress.country}</p>
                {shippingAddress.phone && <p className="mt-1 text-xs text-[#525B69]">{shippingAddress.phone}</p>}
              </div>

              {/* Coupon code input */}
              <div className="pt-2 border-t border-[#E4E7EC]">
                <label htmlFor="coupon-code" className="block text-sm font-medium text-[#111827] mb-1.5">
                  Promotional code (optional)
                </label>
                <div className="flex gap-2">
                  <input
                    id="coupon-code"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Try SAVE10, FLAT25, or WELCOME15"
                    className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg font-mono uppercase"
                  />
                  <Button
                    variant="secondary"
                    disabled={!couponInput.trim() || applyCouponMutation.isPending}
                    onClick={() => applyCouponMutation.mutate(couponInput)}
                  >
                    Apply
                  </Button>
                </div>
                {appliedCoupon && (
                  <p className="mt-1.5 text-xs text-[#166534] font-medium">
                    Applied {appliedCoupon.code} (−{formatMoney(appliedCoupon.discountCents)})
                  </p>
                )}
              </div>

              <div className="pt-4 flex items-center justify-between gap-4 border-t border-[#E4E7EC]">
                <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
                <Button
                  size="lg"
                  disabled={createOrderMutation.isPending}
                  onClick={() => createOrderMutation.mutate()}
                >
                  {createOrderMutation.isPending ? 'Reserving stock...' : 'Place order & continue to payment'}
                </Button>
              </div>
            </div>
          )}

          {step === 3 && placedOrder && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827] font-sans flex items-center gap-2">
                    <CreditCard className="w-5 h-5" strokeWidth={1.6} />
                    Test-mode card payment
                  </h2>
                  <p className="text-sm text-[#525B69] mt-1">
                    Order <span className="font-mono text-[#111827]">{placedOrder.orderNumber}</span> is reserved for 30 minutes.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-[#525B69]">
                  <Lock className="w-3.5 h-3.5" />
                  Signed webhook
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F8F9FA] border border-[#E4E7EC] text-xs text-[#525B69] space-y-1">
                <p><strong className="text-[#111827]">Success card:</strong> <span className="font-mono">4242 4242 4242 4242</span></p>
                <p><strong className="text-[#111827]">Decline test card:</strong> <span className="font-mono">4000 0000 0000 0002</span></p>
              </div>

              {paymentError && (
                <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                  {paymentError}
                </div>
              )}

              <div className="space-y-4">
                <InputField
                  label="Card number"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="font-mono"
                />
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    label="Expiry"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="font-mono"
                  />
                  <InputField
                    label="CVC"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  size="lg"
                  className="flex-1"
                  disabled={payMutation.isPending}
                  onClick={() => payMutation.mutate('succeed')}
                >
                  {payMutation.isPending
                    ? 'Verifying payment...'
                    : `Pay ${formatMoney(placedOrder.totalCents)}`}
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={payMutation.isPending}
                  onClick={() => payMutation.mutate('fail')}
                >
                  Simulate decline
                </Button>
              </div>

              <p className="text-xs text-[#525B69]">
                Need to pay later? View or cancel anytime from{' '}
                <Link to={`/orders/${placedOrder.id}`} className="underline text-[#111827]">
                  order details
                </Link>.
              </p>
            </div>
          )}
        </div>

        {/* Summary sidebar */}
        <aside className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111827] font-sans">Items</h2>
          <ul className="divide-y divide-[#F1F3F5] max-h-72 overflow-y-auto">
            {(placedOrder ? placedOrder.items : cart.items).map((item) => (
              <li key={item.productId} className="py-3 flex gap-3 items-center">
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  width={56}
                  height={56}
                  className="w-14 h-14 rounded-md object-cover bg-[#F1F3F5] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#111827] truncate">{item.name}</p>
                  <p className="text-xs text-[#525B69] font-mono tabular-nums">
                    Qty {item.quantity} × {formatMoney(item.priceCents)}
                  </p>
                </div>
                <span className="text-sm font-mono tabular-nums text-[#111827]">
                  {formatMoney(item.priceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 text-sm pt-4 border-t border-[#E4E7EC]">
            <div className="flex justify-between">
              <dt className="text-[#525B69]">Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatMoney(subtotalCents)}</dd>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between text-[#166534]">
                <dt>Discount ({placedOrder?.couponCode ?? appliedCoupon?.code})</dt>
                <dd className="font-mono tabular-nums">−{formatMoney(discountCents)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#525B69]">Shipping</dt>
              <dd className="font-mono tabular-nums">
                {shippingCents === 0 ? 'Free' : formatMoney(shippingCents)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E7EC] text-base font-semibold text-[#111827]">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatMoney(totalCents)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
