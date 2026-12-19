import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../lib/api';
import { formatMoney, getApiErrorMessage } from '../../lib/format';
import type { AdminDashboardData } from '../../types';
import { ErrorState, Skeleton } from '../../components/ui';

export default function AdminDashboardPage() {
  const query = useQuery<AdminDashboardData>({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const res = await api.get('/admin/dashboard');
      return res.data.data;
    },
  });

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((k) => <Skeleton key={k} className="h-28 w-full" />)}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(query.error)}
        onRetry={() => query.refetch()}
      />
    );
  }

  const data = query.data;

  return (
    <div className="space-y-8">
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total revenue', value: formatMoney(data.totalRevenueCents) },
          { label: 'Orders today', value: String(data.ordersToday) },
          { label: 'Total orders', value: String(data.totalOrders) },
          { label: 'Low-stock SKUs (<5)', value: String(data.lowStockProducts.length) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white border border-[#E4E7EC] rounded-lg p-5"
          >
            <p className="text-xs font-medium text-[#525B69]">{stat.label}</p>
            <p className="mt-2 text-2xl font-mono font-medium text-[#111827] tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue chart */}
      <section className="bg-white border border-[#E4E7EC] rounded-lg p-6">
        <div className="flex items-baseline justify-between gap-4 mb-6">
          <h2 className="text-base font-semibold text-[#111827] font-sans">
            Revenue (last 14 days)
          </h2>
          <span className="text-xs text-[#525B69]">Paid, shipped &amp; delivered orders</span>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#525B69' }}
                axisLine={{ stroke: '#E4E7EC' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) => `$${v}`}
                tick={{ fontSize: 12, fill: '#525B69' }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip
                formatter={(value: unknown) => [formatMoney(Math.round(Number(value) * 100)), 'Revenue']}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E4E7EC',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="revenueDollars" fill="#1E3A5F" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Top selling & Low stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC]">
            <h2 className="text-base font-semibold text-[#111827] font-sans">
              Top 5 selling products
            </h2>
          </div>
          {data.topProducts.length === 0 ? (
            <p className="p-6 text-sm text-[#525B69]">No completed sales yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E4E7EC] text-xs text-[#525B69]">
                    <th className="px-6 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Units</th>
                    <th className="px-6 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5]">
                  {data.topProducts.map((item) => (
                    <tr key={item.productId}>
                      <td className="px-6 py-3">
                        <p className="font-medium text-[#111827]">{item.name}</p>
                        <p className="text-xs font-mono text-[#525B69]">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#525B69]">
                        {item.unitsSold}
                      </td>
                      <td className="px-6 py-3 text-right font-mono tabular-nums text-[#111827]">
                        {formatMoney(item.revenueCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#111827] font-sans">
              Low-stock alerts (&lt; 5 units)
            </h2>
            <Link to="/admin/products" className="text-xs font-medium text-[#1E3A5F] hover:underline">
              Restock
            </Link>
          </div>
          {data.lowStockProducts.length === 0 ? (
            <p className="p-6 text-sm text-[#525B69]">All active products have 5 or more units in stock.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E4E7EC] text-xs text-[#525B69]">
                    <th className="px-6 py-3">Product</th>
                    <th className="px-6 py-3 text-right">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F5]">
                  {data.lowStockProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-6 py-3">
                        <p className="font-medium text-[#111827]">{p.name}</p>
                        <p className="text-xs font-mono text-[#525B69]">{p.sku}</p>
                      </td>
                      <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-[#9A5B13]">
                        {p.stock} left
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
