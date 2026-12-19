import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Heart, Minus, Plus, Star, Trash2, Edit2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import type { z } from 'zod';
import { useCart, useWishlist } from '../../hooks/useCart';
import { api } from '../../lib/api';
import { formatDate, formatMoney, getApiErrorMessage } from '../../lib/format';
import { reviewFormSchema } from '../../lib/schemas';
import { useAuthStore } from '../../store/useAuthStore';
import type { Product, Review } from '../../types';
import {
  Button,
  ErrorState,
  SafeImage,
  Skeleton,
  StarRating,
  TextareaField,
} from '../../components/ui';
import { ProductCard } from './ProductCard';

type ReviewFormValues = z.infer<typeof reviewFormSchema>;

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);

  const user = useAuthStore((s) => s.user);
  const { addToCart, isAdding } = useCart();
  const { isSaved, toggle } = useWishlist();
  const queryClient = useQueryClient();

  const detailQuery = useQuery<{
    product: Product;
    related: Product[];
    reviews: Review[];
  }>({
    queryKey: ['product', slug],
    queryFn: async () => {
      const res = await api.get(`/products/${slug}`);
      return res.data.data;
    },
    enabled: Boolean(slug),
  });

  const product = detailQuery.data?.product;

  const eligibilityQuery = useQuery<{
    canReview: boolean;
    existingReview: Review | null;
    reason?: string;
  }>({
    queryKey: ['review-eligibility', product?.id],
    queryFn: async () => {
      const res = await api.get(`/reviews/product/${product!.id}/eligibility`);
      return res.data.data;
    },
    enabled: Boolean(user && product?.id),
  });

  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const currentRating = form.watch('rating');

  const createReviewMutation = useMutation({
    mutationFn: async (values: ReviewFormValues) => {
      await api.post(`/reviews/product/${product!.id}`, values);
    },
    onSuccess: () => {
      toast.success('Review published');
      form.reset({ rating: 5, comment: '' });
      queryClient.invalidateQueries({ queryKey: ['product', slug] });
      queryClient.invalidateQueries({ queryKey: ['review-eligibility', product?.id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not submit review')),
  });

  const updateReviewMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: ReviewFormValues }) => {
      await api.patch(`/reviews/${id}`, values);
    },
    onSuccess: () => {
      toast.success('Review updated');
      setEditingReviewId(null);
      form.reset({ rating: 5, comment: '' });
      queryClient.invalidateQueries({ queryKey: ['product', slug] });
      queryClient.invalidateQueries({ queryKey: ['review-eligibility', product?.id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update review')),
  });

  const deleteReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      await api.delete(`/reviews/${reviewId}`);
    },
    onSuccess: () => {
      toast.success('Review deleted');
      setEditingReviewId(null);
      queryClient.invalidateQueries({ queryKey: ['product', slug] });
      queryClient.invalidateQueries({ queryKey: ['review-eligibility', product?.id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not delete review')),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <Skeleton className="lg:col-span-7 aspect-[4/3] w-full" />
        <div className="lg:col-span-5 space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <ErrorState
          message={getApiErrorMessage(detailQuery.error, 'Product not found')}
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const images = product.images.length > 0 ? product.images : [''];
  const activeImg = images[Math.min(selectedImageIdx, images.length - 1)];
  const reviews = detailQuery.data?.reviews ?? [];
  const related = detailQuery.data?.related ?? [];
  const outOfStock = product.stock === 0;
  const eligibility = eligibilityQuery.data;

  const onSubmitReview = (values: ReviewFormValues) => {
    if (editingReviewId) {
      updateReviewMutation.mutate({ id: editingReviewId, values });
    } else {
      createReviewMutation.mutate(values);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#525B69] mb-6 flex items-center gap-2">
        <Link to="/products" className="hover:text-[#111827]">Shop</Link>
        <span aria-hidden="true">/</span>
        {product.category && (
          <>
            <Link to={`/products?category=${product.category.slug}`} className="hover:text-[#111827]">
              {product.category.name}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="text-[#111827] truncate">{product.name}</span>
      </nav>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Image gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F1F3F5] border border-[#E4E7EC]">
            <SafeImage
              src={activeImg}
              alt={product.name}
              width={800}
              height={600}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={`View image ${idx + 1} of ${product.name}`}
                  className={`aspect-[4/3] rounded-md overflow-hidden border transition-colors cursor-pointer ${
                    idx === selectedImageIdx
                      ? 'border-[#111827]'
                      : 'border-[#E4E7EC] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} view ${idx + 1}`}
                    width={160}
                    height={120}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky purchase module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3 text-xs text-[#525B69]">
              <span>{product.category?.name ?? 'Object'}</span>
              <span className="font-mono">{product.sku}</span>
            </div>
            <h1 className="mt-2 font-display text-3xl text-[#111827] leading-tight">
              {product.name}
            </h1>
            <div className="mt-3 flex items-center gap-2 text-sm text-[#525B69]">
              <StarRating rating={product.avgRating} size="sm" />
              <span className="font-mono tabular-nums text-[#111827]">
                {product.avgRating > 0 ? product.avgRating.toFixed(1) : '—'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between pt-3 border-t border-[#E4E7EC]">
            <span className="text-2xl font-mono font-medium text-[#111827] tabular-nums">
              {formatMoney(product.priceCents)}
            </span>
            <span
              className={`text-xs font-semibold tabular-nums ${
                outOfStock
                  ? 'text-[#991B1B]'
                  : product.stock < 5
                  ? 'text-[#9A5B13]'
                  : 'text-[#166534]'
              }`}
            >
              {outOfStock
                ? 'Out of stock'
                : product.stock < 5
                ? `Low stock — ${product.stock} left`
                : `In stock (${product.stock})`}
            </span>
          </div>

          <p className="text-sm text-[#525B69] leading-relaxed">{product.description}</p>

          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#E4E7EC] rounded-lg min-h-[46px]">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1 || outOfStock}
                aria-label="Decrease quantity"
                className="px-3 text-[#111827] disabled:opacity-30 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-mono tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                disabled={qty >= product.stock || outOfStock}
                aria-label="Increase quantity"
                className="px-3 text-[#111827] disabled:opacity-30 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <Button
              size="lg"
              className="flex-1"
              disabled={outOfStock || isAdding}
              onClick={() => addToCart(product, qty)}
            >
              {outOfStock ? 'Out of stock' : 'Add to bag'}
            </Button>

            <button
              type="button"
              onClick={() => toggle(product.id)}
              aria-label={isSaved(product.id) ? 'Remove from wishlist' : 'Save to wishlist'}
              className="min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-lg border border-[#E4E7EC] hover:border-[#111827] cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${isSaved(product.id) ? 'fill-[#111827] text-[#111827]' : 'text-[#111827]'}`}
                strokeWidth={1.6}
              />
            </button>
          </div>

          {Object.keys(product.specs ?? {}).length > 0 && (
            <div className="pt-5 border-t border-[#E4E7EC]">
              <h2 className="text-sm font-semibold text-[#111827] font-sans mb-3">
                Specifications
              </h2>
              <dl className="divide-y divide-[#F1F3F5] text-sm">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="py-2 flex justify-between gap-4">
                    <dt className="text-[#525B69]">{k}</dt>
                    <dd className="text-[#111827] font-medium text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Reviews section */}
      <section className="mt-16 pt-12 border-t border-[#E4E7EC]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl text-[#111827]">Customer reviews</h2>
            <div className="flex items-center gap-3">
              <span className="text-4xl font-mono font-medium text-[#111827] tabular-nums">
                {product.avgRating > 0 ? product.avgRating.toFixed(1) : '—'}
              </span>
              <div>
                <StarRating rating={product.avgRating} size="md" />
                <p className="text-xs text-[#525B69] mt-1 tabular-nums">
                  Based on {product.reviewCount} verified {product.reviewCount === 1 ? 'review' : 'reviews'}
                </p>
              </div>
            </div>

            {!user ? (
              <p className="text-sm text-[#525B69] pt-2">
                <Link to="/login" className="underline text-[#111827]">Sign in</Link> after receiving a delivered order to write a review.
              </p>
            ) : eligibility?.canReview && (!eligibility.existingReview || editingReviewId) ? (
              <form
                onSubmit={form.handleSubmit(onSubmitReview)}
                className="pt-4 space-y-4 border-t border-[#E4E7EC]"
              >
                <p className="text-sm font-semibold text-[#111827]">
                  {editingReviewId ? 'Edit your review' : 'Write a verified review'}
                </p>
                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-[#111827]">Rating</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => form.setValue('rating', star)}
                        aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= currentRating
                              ? 'fill-[#111827] text-[#111827]'
                              : 'text-[#CBD2D9]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <TextareaField
                  label="Comment"
                  rows={3}
                  placeholder="Share how this object performs in daily use..."
                  error={form.formState.errors.comment?.message}
                  {...form.register('comment')}
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={createReviewMutation.isPending || updateReviewMutation.isPending}
                  >
                    {editingReviewId ? 'Save changes' : 'Post review'}
                  </Button>
                  {editingReviewId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingReviewId(null);
                        form.reset({ rating: 5, comment: '' });
                      }}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            ) : eligibility && !eligibility.canReview ? (
              <p className="text-xs text-[#525B69] pt-2 leading-relaxed">
                {eligibility.reason}
              </p>
            ) : null}
          </div>

          <div className="lg:col-span-8">
            {reviews.length === 0 ? (
              <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-sm text-[#525B69]">
                No reviews yet. Customers with a delivered order can share the first impression.
              </div>
            ) : (
              <ul className="divide-y divide-[#E4E7EC] bg-white border border-[#E4E7EC] rounded-lg px-6">
                {reviews.map((rev) => {
                  const canManage = user && (user.id === rev.userId || user.role === 'admin');
                  return (
                    <li key={rev.id} className="py-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-semibold text-[#111827]">{rev.userName}</span>
                            <span aria-hidden="true" className="text-[#CBD2D9]">·</span>
                            <span className="text-xs text-[#525B69]">{formatDate(rev.createdAt)}</span>
                          </div>
                          <div className="mt-1.5">
                            <StarRating rating={rev.rating} size="sm" />
                          </div>
                        </div>
                        {canManage && (
                          <div className="flex items-center gap-1">
                            {user.id === rev.userId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReviewId(rev.id);
                                  form.reset({ rating: rev.rating, comment: rev.comment });
                                }}
                                aria-label="Edit review"
                                className="p-1.5 text-[#525B69] hover:text-[#111827] cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteReviewMutation.mutate(rev.id)}
                              aria-label="Delete review"
                              className="p-1.5 text-[#525B69] hover:text-[#991B1B] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="mt-2.5 text-sm text-[#344054] leading-relaxed">{rev.comment}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E4E7EC]">
          <h2 className="font-display text-2xl text-[#111827] mb-6">Related objects</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onAddToCart={(item) => addToCart(item, 1)}
                isWishlisted={isSaved(p.id)}
                onToggleWishlist={toggle}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
