import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useCart, useWishlist } from '../../hooks/useCart';
import { api } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/format';
import type { Category, Pagination, Product } from '../../types';
import { Button, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { ProductCard } from './ProductCard';

export default function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const urlSearch = searchParams.get('search') ?? '';
  const category = searchParams.get('category') ?? '';
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';
  const minRating = searchParams.get('minRating') ?? '';
  const inStock = searchParams.get('inStock') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(updates)) {
          if (v === null || v === '') next.delete(k);
          else next.set(k, v);
        }
        if (resetPage) next.delete('page');
        return next;
      });
    },
    [setSearchParams]
  );

  // Debounce search query by 400ms and sync directly to URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== urlSearch) {
        updateParams({ search: searchInput.trim() || null });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, updateParams]);

  const categoriesQuery = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories');
      return res.data.data;
    },
  });

  const productsQuery = useQuery<{ items: Product[]; pagination: Pagination }>({
    queryKey: ['products', urlSearch, category, minPrice, maxPrice, minRating, inStock, sort, page],
    queryFn: async () => {
      const params: Record<string, string | number> = { sort, page, limit: 12 };
      if (urlSearch) params.search = urlSearch;
      if (category) params.category = category;
      if (minPrice) params.minPrice = Math.round(Number(minPrice) * 100);
      if (maxPrice) params.maxPrice = Math.round(Number(maxPrice) * 100);
      if (minRating) params.minRating = Number(minRating);
      if (inStock === 'true') params.inStock = 'true';

      const res = await api.get('/products', { params });
      return res.data.data;
    },
  });

  const { addToCart } = useCart();
  const { isSaved, toggle } = useWishlist();

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasFilters = Boolean(urlSearch || category || minPrice || maxPrice || minRating || inStock);

  const FilterControls = (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-[#111827] mb-3">Category</h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParams({ category: null })}
            className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors cursor-pointer ${
              category === ''
                ? 'bg-[#111827] text-white font-medium'
                : 'text-[#525B69] hover:bg-[#ECEFF3] hover:text-[#111827]'
            }`}
          >
            All categories
          </button>
          {categoriesQuery.data?.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParams({ category: cat.slug })}
              className={`w-full flex items-center justify-between text-left px-3 py-2 text-sm rounded-md transition-colors cursor-pointer ${
                category === cat.slug
                  ? 'bg-[#111827] text-white font-medium'
                  : 'text-[#525B69] hover:bg-[#ECEFF3] hover:text-[#111827]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs font-mono tabular-nums opacity-75">
                {cat.productCount ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E4E7EC]">
        <h3 className="text-sm font-semibold text-[#111827] mb-3">Price range ($)</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="min-price" className="sr-only">Minimum price</label>
            <input
              id="min-price"
              type="number"
              min={0}
              placeholder="Min"
              value={minPrice}
              onChange={(e) => updateParams({ minPrice: e.target.value || null })}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="max-price" className="sr-only">Maximum price</label>
            <input
              id="max-price"
              type="number"
              min={0}
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => updateParams({ maxPrice: e.target.value || null })}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md font-mono tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="pt-5 border-t border-[#E4E7EC]">
        <h3 className="text-sm font-semibold text-[#111827] mb-3">Minimum rating</h3>
        <select
          aria-label="Filter by minimum rating"
          value={minRating}
          onChange={(e) => updateParams({ minRating: e.target.value || null })}
          className="w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md"
        >
          <option value="">Any rating</option>
          <option value="4">4+ stars</option>
          <option value="3">3+ stars</option>
          <option value="2">2+ stars</option>
        </select>
      </div>

      <div className="pt-5 border-t border-[#E4E7EC]">
        <label className="flex items-center gap-2.5 text-sm text-[#111827] cursor-pointer">
          <input
            type="checkbox"
            checked={inStock === 'true'}
            onChange={(e) => updateParams({ inStock: e.target.checked ? 'true' : null })}
            className="w-4 h-4 rounded border-[#CBD2D9] accent-[#111827]"
          />
          In stock only
        </label>
      </div>

      {hasFilters && (
        <Button variant="secondary" size="sm" onClick={clearFilters} className="w-full">
          Clear all filters
        </Button>
      )}
    </div>
  );

  const pagination = productsQuery.data?.pagination;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E4E7EC]">
        <div>
          <h1 className="font-display text-3xl text-[#111827]">
            {category
              ? categoriesQuery.data?.find((c) => c.slug === category)?.name ?? 'Catalog'
              : 'All products'}
          </h1>
          <p className="mt-1 text-sm text-[#525B69] tabular-nums">
            {pagination ? `${pagination.total} items available` : 'Loading catalog...'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="w-4 h-4 text-[#525B69] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="catalog-search" className="sr-only">Search products</label>
            <input
              id="catalog-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or description..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg"
            />
          </div>

          <label htmlFor="catalog-sort" className="sr-only">Sort products</label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-lg min-h-[40px]"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest rated</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-white border border-[#E4E7EC] rounded-lg cursor-pointer min-h-[40px]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop filter sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 bg-white border border-[#E4E7EC] rounded-lg p-5">
            {FilterControls}
          </div>
        </aside>

        {/* Product grid */}
        <div className="lg:col-span-9">
          {productsQuery.isError ? (
            <ErrorState
              message={getApiErrorMessage(productsQuery.error)}
              onRetry={() => productsQuery.refetch()}
            />
          ) : productsQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((k) => (
                <div key={k} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
                  <Skeleton className="aspect-[4/3] w-full" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-8 w-full" />
                </div>
              ))}
            </div>
          ) : productsQuery.data?.items.length === 0 ? (
            <EmptyState
              title="No matching products"
              description="Try widening your price range, clearing filters, or searching a different keyword."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {productsQuery.data?.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={(p) => addToCart(p, 1)}
                    isWishlisted={isSaved(product.id)}
                    onToggleWishlist={toggle}
                  />
                ))}
              </div>

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <nav
                  aria-label="Catalog pagination"
                  className="mt-10 pt-6 border-t border-[#E4E7EC] flex items-center justify-between gap-4"
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => updateParams({ page: String(pagination.page - 1) }, false)}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-[#525B69] font-mono tabular-nums">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => updateParams({ page: String(pagination.page + 1) }, false)}
                  >
                    Next
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-full max-w-xs h-full bg-white p-6 overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-semibold text-[#111827] font-sans">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-md hover:bg-[#ECEFF3] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterControls}
          </div>
        </div>
      )}
    </div>
  );
}
