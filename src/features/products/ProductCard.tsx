import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { formatMoney } from '../../lib/format';
import { SafeImage, StarRating } from '../../components/ui';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
}

export function ProductCard({
  product,
  onAddToCart,
  isWishlisted = false,
  onToggleWishlist,
}: ProductCardProps) {
  const outOfStock = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock < 5;

  return (
    <article className="group flex flex-col bg-white border border-[#E4E7EC] rounded-lg overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-[#F1F3F5] overflow-hidden">
        <Link to={`/products/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images[0]}
            alt={product.name}
            width={480}
            height={360}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className="absolute top-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white text-[#111827] border border-[#E4E7EC] transition-colors cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${isWishlisted ? 'fill-[#111827] text-[#111827]' : ''}`}
              strokeWidth={1.6}
            />
          </button>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-[#525B69]">
          <span className="truncate">{product.category?.name ?? 'Object'}</span>
          {outOfStock ? (
            <span className="text-[#991B1B] font-medium shrink-0">Out of stock</span>
          ) : lowStock ? (
            <span className="text-[#9A5B13] font-medium shrink-0 tabular-nums">
              Only {product.stock} left
            </span>
          ) : null}
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mt-1.5 text-[15px] font-semibold text-[#111827] hover:underline leading-snug line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#525B69]">
          <StarRating rating={product.avgRating} size="sm" />
          <span className="tabular-nums">
            {product.reviewCount > 0 ? `(${product.reviewCount})` : 'No reviews'}
          </span>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <span className="text-[15px] font-mono font-medium text-[#111827] tabular-nums">
            {formatMoney(product.priceCents)}
          </span>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(product)}
            className="px-3 py-1.5 text-xs font-semibold rounded-md border border-[#E4E7EC] text-[#111827] hover:bg-[#111827] hover:text-white hover:border-[#111827] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            {outOfStock ? 'Sold out' : 'Add to bag'}
          </button>
        </div>
      </div>
    </article>
  );
}
