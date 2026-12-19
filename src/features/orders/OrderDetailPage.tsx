import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { formatDateTime, formatMoney, getApiErrorMessage } from '../../lib/format';
import type { Order } from '../../types';
import { Button, ErrorState, SafeImage, Skeleton, StatusText } from '../../components/ui';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const orderQuery = useQuery<Order>({
    queryKey: ['order', id],
    queryFn: async () => {
      const res = await api.get(`/orders/${id}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/orders/${id}/cancel`, {
        reason: 'Cancelled by customer',
      });
      return res.data.data as Order;
    },
    onSuccess: () => {
      toast.success('Order cancelled and stock restored');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not cancel order')),
  });

  const payMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/payments/confirm-test', {
        orderId: id,
        cardNumber: '4242424242424242',
        outcome: 'succeed',
      });
      return res.data.data;
    },
    onSuccess: () => {
      toast.success('Payment verified');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not complete payment')),
  });

  if (orderQuery.isLoading) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <ErrorState message={getApiErrorMessage(orderQuery.error)} />
      </div>
    );
  }

  const order = orderQuery.data;
  const canCancel = order.status === 'pending' || order.status === 'paid';

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="no-print mb-6 flex items-center justify-between gap-4">
        <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm text-[#525B69] hover:text-[#111827]">
          <ArrowLeft className="w-4 h-4" />
          Back to orders
        </Link>
        <Button variant="secondary" size="sm" onClick={() => window.print()}>
          <Printer className="w-4 h-4" />
          Print invoice
        </Button>
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E4E7EC]">
          <div>
            <p className="text-xs text-[#525B69] font-mono">Invoice &amp; Order Receipt</p>
            <h1 className="font-display text-3xl text-[#111827] mt-1">{order.orderNumber}</h1>
            <p className="text-xs text-[#525B69] mt-1">
              Placed {formatDateTime(order.createdAt)}
            </p>
          </div>
          <div className="sm:text-right space-y-2">
            <div><StatusText status={order.status} /></div>
            {order.paymentMethodSummary && (
              <p className="text-xs font-mono text-[#525B69]">{order.paymentMethodSummary}</p>
            )}
          </div>
        </div>

        {/* Items snapshot */}
        <div>
          <h2 className="text-sm font-semibold text-[#111827] font-sans mb-3">Order items</h2>
          <ul className="divide-y divide-[#E4E7EC]">
            {order.items.map((item) => (
              <li key={item.productId} className="py-4 flex items-center gap-4">
                <SafeImage
                  src={item.image}
                  alt={item.name}
                  width={64}
                  height={64}
                  className="w-16 h-16 rounded-md object-cover bg-[#F1F3F5] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#111827] truncate">{item.name}</p>
                  <p className="text-xs text-[#525B69] font-mono mt-0.5">
                    {item.sku} · Qty {item.quantity} × {formatMoney(item.priceCents)}
                  </p>
                </div>
                <span className="text-sm font-mono font-medium tabular-nums text-[#111827]">
                  {formatMoney(item.priceCents * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 border-t border-[#E4E7EC]">
          <div className="text-sm text-[#344054] space-y-1">
            <h2 className="font-semibold text-[#111827] font-sans mb-2">Shipping address</h2>
            <p className="font-medium text-[#111827]">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.line1}</p>
            {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
            <p>
              {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
              {order.shippingAddress.postalCode}
            </p>
            <p>{order.shippingAddress.country}</p>
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#525B69]">Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatMoney(order.subtotalCents)}</dd>
            </div>
            {order.discountCents > 0 && (
              <div className="flex justify-between text-[#166534]">
                <dt>Discount ({order.couponCode})</dt>
                <dd className="font-mono tabular-nums">−{formatMoney(order.discountCents)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#525B69]">Shipping</dt>
              <dd className="font-mono tabular-nums">
                {order.shippingCents === 0 ? 'Free' : formatMoney(order.shippingCents)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E7EC] text-base font-semibold text-[#111827]">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatMoney(order.totalCents)}</dd>
            </div>
          </dl>
        </div>

        {/* Actions */}
        {(canCancel || order.status === 'pending') && (
          <div className="no-print pt-6 border-t border-[#E4E7EC] flex flex-wrap items-center justify-end gap-3">
            {order.status === 'pending' && (
              <Button
                disabled={payMutation.isPending}
                onClick={() => payMutation.mutate()}
              >
                {payMutation.isPending ? 'Processing...' : 'Pay now (test card)'}
              </Button>
            )}
            {canCancel && (
              <Button
                variant="danger"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
              >
                {cancelMutation.isPending ? 'Cancelling...' : 'Cancel order'}
              </Button>
            )}
          </div>
        )}
        {order.cancelReason && (
          <p className="text-xs text-[#991B1B] pt-2 border-t border-[#E4E7EC]">
            Cancellation note: {order.cancelReason}
          </p>
        )}
      </div>
    </div>
  );
}
