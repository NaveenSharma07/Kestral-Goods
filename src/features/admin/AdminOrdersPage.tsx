import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { formatDate, formatMoney, getApiErrorMessage } from '../../lib/format';
import type { Order, OrderStatus } from '../../types';
import { Button, ErrorState, Skeleton, StatusText } from '../../components/ui';

export default function AdminOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const queryClient = useQueryClient();

  const ordersQuery = useQuery<Order[]>({
    queryKey: ['admin-orders', statusFilter, fromDate, toDate],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      const res = await api.get('/admin/orders', { params });
      return res.data.data;
    },
  });

  const transitionMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      await api.patch(`/admin/orders/${id}/status`, { status });
    },
    onSuccess: (_data, vars) => {
      toast.success(`Order marked as ${vars.status}`);
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update order status')),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4 bg-white border border-[#E4E7EC] rounded-lg p-4">
        <div className="space-y-1">
          <label htmlFor="admin-order-status" className="block text-xs font-medium text-[#525B69]">
            Status
          </label>
          <select
            id="admin-order-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="admin-from-date" className="block text-xs font-medium text-[#525B69]">
            From date
          </label>
          <input
            id="admin-from-date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="admin-to-date" className="block text-xs font-medium text-[#525B69]">
            To date
          </label>
          <input
            id="admin-to-date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg"
          />
        </div>

        {(statusFilter || fromDate || toDate) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatusFilter('');
              setFromDate('');
              setToDate('');
            }}
          >
            Clear
          </Button>
        )}
      </div>

      {ordersQuery.isLoading ? (
        <Skeleton className="h-80 w-full" />
      ) : ordersQuery.isError ? (
        <ErrorState message={getApiErrorMessage(ordersQuery.error)} />
      ) : (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-xs font-semibold text-[#525B69]">
                <th className="px-5 py-3.5">Order</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Fulfillment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {ordersQuery.data?.map((order) => (
                <tr key={order.id} className="hover:bg-[#F8F9FA]">
                  <td className="px-5 py-4 font-mono font-medium text-[#111827] whitespace-nowrap">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-[#111827]">{order.customerName}</p>
                    <p className="text-xs text-[#525B69]">{order.customerEmail}</p>
                  </td>
                  <td className="px-4 py-4 text-[#525B69] whitespace-nowrap">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="px-4 py-4">
                    <StatusText status={order.status} />
                  </td>
                  <td className="px-4 py-4 text-right font-mono tabular-nums text-[#111827]">
                    {formatMoney(order.totalCents)}
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap space-x-2">
                    {order.status === 'paid' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={transitionMutation.isPending}
                        onClick={() => transitionMutation.mutate({ id: order.id, status: 'shipped' })}
                      >
                        Mark shipped
                      </Button>
                    )}
                    {order.status === 'shipped' && (
                      <Button
                        size="sm"
                        disabled={transitionMutation.isPending}
                        onClick={() => transitionMutation.mutate({ id: order.id, status: 'delivered' })}
                      >
                        Mark delivered
                      </Button>
                    )}
                    {(order.status === 'pending' || order.status === 'paid') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={transitionMutation.isPending}
                        onClick={() => transitionMutation.mutate({ id: order.id, status: 'cancelled' })}
                      >
                        Cancel
                      </Button>
                    )}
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
