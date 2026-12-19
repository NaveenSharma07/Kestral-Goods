import { Link } from 'react-router-dom';
import { useCart, useWishlist } from '../../hooks/useCart';
import { Button, EmptyState, ErrorState, Skeleton } from '../../components/ui';
import { ProductCard } from '../products/ProductCard';

export default function WishlistPage() {
  const { wishlistProducts, isLoading, isError, isSaved, toggle, refetch } = useWishlist();
  const { addToCart } = useCart();

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl text-[#111827]">Saved wishlist</h1>
        <p className="mt-1 text-sm text-[#525B69]">
          Objects you have bookmarked for later purchase.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((k) => <Skeleton key={k} className="aspect-[4/3] w-full" />)}
        </div>
      ) : isError ? (
        <ErrorState message="Could not load wishlist" onRetry={() => refetch()} />
      ) : wishlistProducts.length === 0 ? (
        <EmptyState
          title="No saved items yet"
          description="Tap the heart icon on any product to save it to your wishlist."
          action={<Link to="/products"><Button>Explore products</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlistProducts.map((product) => (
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
    </div>
  );
}
