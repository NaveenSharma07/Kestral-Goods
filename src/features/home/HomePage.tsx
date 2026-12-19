import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart, useWishlist } from '../../hooks/useCart';
import { api } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/format';
import type { Category, Product } from '../../types';
import { ErrorState, SafeImage, Skeleton } from '../../components/ui';
import { ProductCard } from '../products/ProductCard';

export default function HomePage() {
  const { addToCart } = useCart();
  const { isSaved, toggle } = useWishlist();

  const categoriesQuery = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories');
      return res.data.data;
    },
  });

  const featuredQuery = useQuery<{ items: Product[] }>({
    queryKey: ['products', 'featured'],
    queryFn: async () => {
      const res = await api.get('/products', { params: { featured: 'true', limit: 6 } });
      return res.data.data;
    },
  });

  return (
    <div>
      {/* 1. Storefront Hero */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center py-4 lg:py-8">
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] tracking-tight text-[#111827] text-balance">
              Objects built for quiet, focused desks.
            </h1>
            <p className="mt-5 text-base text-[#525B69] leading-relaxed max-w-md">
              Small-batch lighting, nearfield studio audio, and machined desk instruments finished in brass, anodized aluminum, and walnut.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#111827] hover:bg-[#1E3A5F] rounded-lg transition-colors"
              >
                Shop collection
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products?category=lighting"
                className="text-sm font-medium text-[#111827] underline underline-offset-4 hover:text-[#1E3A5F]"
              >
                Explore lighting
              </Link>
            </div>
            <p className="mt-10 pt-6 border-t border-[#E4E7EC] text-xs text-[#525B69] flex flex-wrap gap-x-4 gap-y-1">
              <span>Free shipping over $150</span>
              <span aria-hidden="true">·</span>
              <span>30-day studio trial</span>
              <span aria-hidden="true">·</span>
              <span>Test-mode checkout</span>
            </p>
          </div>

          <div className="lg:col-span-7 min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] rounded-lg overflow-hidden bg-[#ECEFF3] border border-[#E4E7EC]">
            <SafeImage
              src="/src/assets/images/hero_kestrel_studio_1797656508138.jpg"
              alt="Minimalist studio desk featuring brushed aluminum lamp, reference headphones, and walnut organizer"
              width={960}
              height={540}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E4E7EC]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <h2 className="font-display text-2xl sm:text-3xl text-[#111827]">
            Categories
          </h2>
          <Link
            to="/products"
            className="text-sm font-medium text-[#525B69] hover:text-[#111827] whitespace-nowrap"
          >
            View all products
          </Link>
        </div>

        {categoriesQuery.isError ? (
          <ErrorState
            message={getApiErrorMessage(categoriesQuery.error)}
            onRetry={() => categoriesQuery.refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {categoriesQuery.isLoading
              ? [1, 2, 3].map((k) => (
                  <div key={k} className="space-y-3">
                    <Skeleton className="aspect-[4/3] w-full" />
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                ))
              : categoriesQuery.data?.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?category=${cat.slug}`}
                    className="group block bg-white border border-[#E4E7EC] rounded-lg overflow-hidden hover:border-[#111827] transition-colors"
                  >
                    <div className="aspect-[4/3] bg-[#F1F3F5] overflow-hidden">
                      <SafeImage
                        src={cat.image}
                        alt={cat.name}
                        width={480}
                        height={360}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-lg font-semibold text-[#111827] font-sans">
                          {cat.name}
                        </h3>
                        <span className="text-xs text-[#525B69] font-mono tabular-nums">
                          {cat.productCount ?? 0} items
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-[#525B69] line-clamp-2">
                        {cat.description}
                      </p>
                    </div>
                  </Link>
                ))}
          </div>
        )}
      </section>

      {/* 3. Featured Collection */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E4E7EC]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <h2 className="font-display text-2xl sm:text-3xl text-[#111827]">
            Featured objects
          </h2>
          <Link
            to="/products?sort=rating"
            className="text-sm font-medium text-[#525B69] hover:text-[#111827] whitespace-nowrap"
          >
            Highest rated
          </Link>
        </div>

        {featuredQuery.isError ? (
          <ErrorState
            message={getApiErrorMessage(featuredQuery.error)}
            onRetry={() => featuredQuery.refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredQuery.isLoading
              ? [1, 2, 3, 4, 5, 6].map((k) => (
                  <div key={k} className="bg-white border border-[#E4E7EC] rounded-lg p-4 space-y-3">
                    <Skeleton className="aspect-[4/3] w-full" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ))
              : featuredQuery.data?.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={(p) => addToCart(p, 1)}
                    isWishlisted={isSaved(product.id)}
                    onToggleWishlist={toggle}
                  />
                ))}
          </div>
        )}
      </section>
    </div>
  );
}
