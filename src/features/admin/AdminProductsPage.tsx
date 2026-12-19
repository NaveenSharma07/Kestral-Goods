import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RotateCcw, Trash2, Edit2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';
import { api } from '../../lib/api';
import { formatMoney, getApiErrorMessage } from '../../lib/format';
import { productFormSchema } from '../../lib/schemas';
import type { Category, Product } from '../../types';
import {
  Button,
  ErrorState,
  InputField,
  Modal,
  SafeImage,
  SelectField,
  Skeleton,
  TextareaField,
} from '../../components/ui';

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function AdminProductsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [searchFilter, setSearchFilter] = useState('');
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const productsQuery = useQuery<{ items: Product[] }>({
    queryKey: ['admin-products', searchFilter],
    queryFn: async () => {
      const res = await api.get('/products/admin/all', {
        params: { limit: 100, ...(searchFilter ? { search: searchFilter } : {}) },
      });
      return res.data.data;
    },
  });

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema) as never,
    defaultValues: {
      name: '',
      slug: '',
      sku: '',
      categoryId: '',
      priceDollars: 100,
      stock: 10,
      description: '',
      imageUrls: '/src/assets/images/category_desk_objects_1797656511905.jpg',
      featured: false,
    },
  });

  const previewUrls = (form.watch('imageUrls') || '')
    .split('\n')
    .map((u) => u.trim())
    .filter(Boolean)
    .slice(0, 4);

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: '',
      slug: '',
      sku: '',
      categoryId: categoriesQuery.data?.[0]?.id ?? '',
      priceDollars: 120,
      stock: 12,
      description: '',
      imageUrls: '/src/assets/images/category_lighting_lamp_1797656511415.jpg',
      featured: false,
    });
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    form.reset({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      categoryId: product.categoryId,
      priceDollars: product.priceCents / 100,
      stock: product.stock,
      description: product.description,
      imageUrls: product.images.join('\n'),
      featured: product.featured,
    });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const images = values.imageUrls
        .split('\n')
        .map((u) => u.trim())
        .filter(Boolean)
        .slice(0, 4);
      const payload = {
        name: values.name,
        slug: values.slug || undefined,
        sku: values.sku,
        categoryId: values.categoryId,
        priceCents: Math.round(values.priceDollars * 100),
        stock: values.stock,
        description: values.description,
        images,
        featured: Boolean(values.featured),
      };
      if (editing) {
        await api.patch(`/products/admin/${editing.id}`, payload);
      } else {
        await api.post('/products/admin', payload);
      }
    },
    onSuccess: () => {
      toast.success(editing ? 'Product updated' : 'Product created');
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not save product')),
  });

  const restockMutation = useMutation({
    mutationFn: async ({ id, stock }: { id: string; stock: number }) => {
      await api.patch(`/products/admin/${id}/restock`, { stock });
    },
    onSuccess: () => {
      toast.success('Stock updated');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update stock')),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/products/admin/${id}`);
    },
    onSuccess: () => {
      toast.success('Product archived (soft-deleted)');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not delete product')),
  });

  const restoreMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/products/admin/${id}/restore`);
    },
    onSuccess: () => {
      toast.success('Product restored');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not restore product')),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="search"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Filter by product name or SKU..."
          className="w-full sm:w-72 px-3.5 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg"
        />
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          New product
        </Button>
      </div>

      {productsQuery.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : productsQuery.isError ? (
        <ErrorState message={getApiErrorMessage(productsQuery.error)} />
      ) : (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-xs font-semibold text-[#525B69]">
                <th className="px-5 py-3.5">Product</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5 text-right">Price</th>
                <th className="px-4 py-3.5">Inline stock</th>
                <th className="px-4 py-3.5">State</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {productsQuery.data?.items.map((product) => {
                const draftVal = stockDrafts[product.id] ?? String(product.stock);
                return (
                  <tr key={product.id} className={product.isDeleted ? 'opacity-60 bg-[#F8F9FA]' : ''}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={product.images[0]}
                          alt={product.name}
                          width={44}
                          height={44}
                          className="w-11 h-11 rounded object-cover bg-[#F1F3F5] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-[#111827] truncate max-w-[220px]">{product.name}</p>
                          <p className="text-xs font-mono text-[#525B69]">{product.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[#525B69] whitespace-nowrap">
                      {product.category?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#111827]">
                      {formatMoney(product.priceCents)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Stock for ${product.name}`}
                          value={draftVal}
                          onChange={(e) =>
                            setStockDrafts((prev) => ({ ...prev, [product.id]: e.target.value }))
                          }
                          disabled={product.isDeleted}
                          className="w-16 px-2 py-1 text-xs font-mono tabular-nums border border-[#E4E7EC] rounded bg-white"
                        />
                        {!product.isDeleted && Number(draftVal) !== product.stock && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              restockMutation.mutate({
                                id: product.id,
                                stock: Math.max(0, Math.floor(Number(draftVal) || 0)),
                              })
                            }
                          >
                            Save
                          </Button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      {product.isDeleted ? (
                        <span className="text-[#991B1B] font-medium">Archived</span>
                      ) : product.stock < 5 ? (
                        <span className="text-[#9A5B13] font-medium">Low stock</span>
                      ) : (
                        <span className="text-[#166534] font-medium">Active</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-2 text-[#525B69] hover:text-[#111827] cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {product.isDeleted ? (
                          <button
                            type="button"
                            onClick={() => restoreMutation.mutate(product.id)}
                            aria-label={`Restore ${product.name}`}
                            className="p-2 text-[#166534] hover:opacity-75 cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(product.id)}
                            aria-label={`Archive ${product.name}`}
                            className="p-2 text-[#525B69] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit product' : 'Create product'}
        maxWidth="max-w-2xl"
      >
        <form
          onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="Product name"
              error={form.formState.errors.name?.message}
              {...form.register('name')}
            />
            <InputField
              label="SKU"
              error={form.formState.errors.sku?.message}
              {...form.register('sku')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SelectField
              label="Category"
              error={form.formState.errors.categoryId?.message}
              {...form.register('categoryId')}
            >
              <option value="">Choose...</option>
              {categoriesQuery.data?.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </SelectField>
            <InputField
              label="Price (USD)"
              type="number"
              step="0.01"
              error={form.formState.errors.priceDollars?.message}
              {...form.register('priceDollars')}
            />
            <InputField
              label="Stock"
              type="number"
              error={form.formState.errors.stock?.message}
              {...form.register('stock')}
            />
          </div>

          <InputField
            label="Slug (optional — auto-generated from name)"
            error={form.formState.errors.slug?.message}
            {...form.register('slug')}
          />

          <TextareaField
            label="Description"
            rows={3}
            error={form.formState.errors.description?.message}
            {...form.register('description')}
          />

          <TextareaField
            label="Image URLs (up to 4, one per line)"
            rows={3}
            error={form.formState.errors.imageUrls?.message}
            {...form.register('imageUrls')}
          />

          {previewUrls.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#525B69]">Image preview</p>
              <div className="grid grid-cols-4 gap-3">
                {previewUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="aspect-[4/3] rounded overflow-hidden border border-[#E4E7EC] bg-[#F1F3F5]"
                  >
                    <SafeImage
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-sm text-[#111827]">
            <input
              type="checkbox"
              className="w-4 h-4 accent-[#111827]"
              {...form.register('featured')}
            />
            Feature on homepage
          </label>

          <div className="pt-4 border-t border-[#E4E7EC] flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : editing ? 'Save changes' : 'Create product'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
