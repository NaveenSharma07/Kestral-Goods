import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { formatDate, formatMoney, getApiErrorMessage } from '../../lib/format';
import type { Order } from '../../types';
import { Button, EmptyState, ErrorState, Skeleton, StatusText } from '../../components/ui';

export default function OrderHistoryPage() {
  const ordersQuery = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await api.get('/orders');
      return res.data.data;
    },
  });

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl text-[#111827]">Order history</h1>
        <p className="mt-1 text-sm text-[#525B69]">
          Track shipments, print invoices, or cancel pending and paid orders before dispatch.
        </p>
      </div>

      {ordersQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((k) => <Skeleton key={k} className="h-24 w-full" />)}
        </div>
      ) : ordersQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(ordersQuery.error)}
          onRetry={() => ordersQuery.refetch()}
        />
      ) : ordersQuery.data?.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Once you place an order, its status and receipt will appear here."
          action={<Link to="/products"><Button>Start shopping</Button></Link>}
        />
      ) : (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-xs font-semibold text-[#525B69]">
                <th className="px-5 py-3.5">Order</th>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Items</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {ordersQuery.data?.map((order) => (
                <tr key={order.id} className="hover:bg-[#F8F9FA] transition-colors">
                  <td className="px-5 py-4 font-mono font-medium text-[#111827] whitespace-nowrap">
                    {order.orderNumber}
                  </td>
                  <td className="px-5 py-4 text-[#525B69] whitespace-nowrap">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-5 py-4 text-[#525B69] tabular-nums">
                    {order.items.reduce((s, i) => s + i.quantity, 0)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusText status={order.status} />
                  </td>
                  <td className="px-5 py-4 text-right font-mono font-medium tabular-nums text-[#111827]">
                    {formatMoney(order.totalCents)}
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <Link
                      to={`/orders/${order.id}`}
                      className="text-sm font-medium text-[#1E3A5F] hover:underline"
                    >
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
