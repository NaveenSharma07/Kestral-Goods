import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { formatMoney, getApiErrorMessage } from '../../lib/format';
import type { Order } from '../../types';
import { Button, ErrorState, Skeleton, StatusText } from '../../components/ui';

export default function OrderSuccessPage() {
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

  const retryPaymentMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/payments/confirm-test', {
        orderId: id,
        cardNumber: '4242424242424242',
        outcome: 'succeed',
      });
      return res.data.data;
    },
    onSuccess: () => {
      toast.success('Payment verified and order marked paid');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Retry failed')),
  });

  if (orderQuery.isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <ErrorState message={getApiErrorMessage(orderQuery.error)} />
      </div>
    );
  }

  const order = orderQuery.data;
  const isPaid = order.status === 'paid' || order.status === 'shipped' || order.status === 'delivered';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center space-y-5">
        {isPaid ? (
          <CheckCircle2 className="w-12 h-12 text-[#166534] mx-auto" strokeWidth={1.5} />
        ) : (
          <AlertTriangle className="w-12 h-12 text-[#9A5B13] mx-auto" strokeWidth={1.5} />
        )}

        <div>
          <h1 className="font-display text-3xl text-[#111827]">
            {isPaid ? 'Order confirmed' : 'Payment pending'}
          </h1>
          <p className="mt-2 text-sm text-[#525B69]">
            Order <span className="font-mono font-medium text-[#111827]">{order.orderNumber}</span>
            {' · '}
            <StatusText status={order.status} />
          </p>
        </div>

        <div className="text-left bg-[#F8F9FA] border border-[#E4E7EC] rounded-lg p-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-[#525B69]">Items</span>
            <span className="font-mono tabular-nums">{order.items.reduce((s, i) => s + i.quantity, 0)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#525B69]">Total</span>
            <span className="font-mono font-semibold tabular-nums text-[#111827]">
              {formatMoney(order.totalCents)}
            </span>
          </div>
          {order.paymentMethodSummary && (
            <div className="flex justify-between">
              <span className="text-[#525B69]">Payment method</span>
              <span className="font-mono text-[#111827]">{order.paymentMethodSummary}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {order.status === 'pending' && (
            <Button
              disabled={retryPaymentMutation.isPending}
              onClick={() => retryPaymentMutation.mutate()}
            >
              {retryPaymentMutation.isPending ? 'Processing...' : 'Retry payment (test card)'}
            </Button>
          )}
          <Link to={`/orders/${order.id}`}>
            <Button variant="secondary">View order details</Button>
          </Link>
          <Link to="/products">
            <Button variant="ghost">Continue shopping</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
