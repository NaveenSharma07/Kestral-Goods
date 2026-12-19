import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { ErrorState, Skeleton } from '../../components/ui';

interface OpenApiSpec {
  info: { title: string; version: string; description: string };
  paths: Record<string, Record<string, { tags?: string[]; summary?: string; security?: unknown[] }>>;
}

export default function ApiDocsPage() {
  const query = useQuery<OpenApiSpec>({
    queryKey: ['openapi-spec'],
    queryFn: async () => (await api.get('/docs/openapi.json')).data,
  });

  if (query.isLoading) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <ErrorState message="Could not load OpenAPI specification" />
      </div>
    );
  }

  const { info, paths } = query.data;
  const rows = Object.entries(paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, op]) => ({
      path,
      method: method.toUpperCase(),
      tag: op.tags?.[0] ?? 'General',
      summary: op.summary ?? '',
      auth: Boolean(op.security && op.security.length > 0),
    }))
  );

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="pb-6 border-b border-[#E4E7EC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-[#111827]">{info.title}</h1>
          <p className="mt-2 text-sm text-[#525B69] max-w-2xl">{info.description}</p>
        </div>
        <a
          href="/api/docs/openapi.json"
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-[#1E3A5F] underline whitespace-nowrap"
        >
          Open raw OpenAPI JSON
        </a>
      </div>

      {/* Data model summary */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl text-[#111827]">Data models</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { name: 'User', fields: 'id, name, email (unique), passwordHash (bcrypt), role, address, isActive, refreshTokenHash' },
            { name: 'Category', fields: 'id, name, slug (unique), description, image' },
            { name: 'Product', fields: 'id, name, slug, description, priceCents, categoryId, images[<=4], stock, sku, avgRating, reviewCount, isDeleted' },
            { name: 'Cart', fields: 'userId (1 per user), items[{ productId, quantity }]' },
            { name: 'Order', fields: 'id, orderNumber, userId, items[price snapshot], shippingAddress, subtotalCents, discountCents, shippingCents, totalCents, status' },
            { name: 'Review', fields: 'id, userId, productId (unique pair), rating (1-5), comment' },
          ].map((m) => (
            <div key={m.name} className="bg-white border border-[#E4E7EC] rounded-lg p-5">
              <h3 className="text-sm font-semibold text-[#111827] font-sans">{m.name}</h3>
              <p className="mt-1.5 text-xs font-mono text-[#525B69] leading-relaxed">{m.fields}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Endpoints table */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl text-[#111827]">REST endpoints</h2>
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-xs font-semibold text-[#525B69]">
                <th className="px-5 py-3">Method</th>
                <th className="px-4 py-3">Path</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Auth</th>
                <th className="px-5 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F5]">
              {rows.map((r, i) => (
                <tr key={`${r.method}-${r.path}-${i}`}>
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-[#1E3A5F]">
                    {r.method}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#111827] whitespace-nowrap">
                    /api{r.path}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#525B69]">{r.tag}</td>
                  <td className="px-4 py-3 text-xs text-[#525B69]">
                    {r.auth ? 'Bearer JWT' : 'Public'}
                  </td>
                  <td className="px-5 py-3 text-xs text-[#344054]">{r.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
