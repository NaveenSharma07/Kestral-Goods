import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../lib/api';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  getApiErrorMessage,
  STANDARD_SHIPPING_CENTS,
} from '../lib/format';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';
import type { CartSummary, Product } from '../types';

export const CART_QUERY_KEY = ['cart'];

export function useCart() {
  const user = useAuthStore((s) => s.user);
  const authReady = useAuthStore((s) => s.authReady);
  const queryClient = useQueryClient();

  const guestCart = useUIStore((s) => s.guestCart);
  const addGuestItem = useUIStore((s) => s.addGuestItem);
  const updateGuestQty = useUIStore((s) => s.updateGuestQty);
  const removeGuestItem = useUIStore((s) => s.removeGuestItem);
  const clearGuestCart = useUIStore((s) => s.clearGuestCart);
  const getGuestCartSummary = useUIStore((s) => s.getGuestCartSummary);
  const setCartDrawerOpen = useUIStore((s) => s.setCartDrawerOpen);

  const serverCartQuery = useQuery<CartSummary>({
    queryKey: CART_QUERY_KEY,
    queryFn: async () => {
      const res = await api.get('/cart');
      return res.data.data;
    },
    enabled: Boolean(user && authReady),
  });

  const cart: CartSummary = user
    ? serverCartQuery.data ?? {
        items: [],
        itemCount: 0,
        subtotalCents: 0,
        shippingCents: 0,
        totalCents: 0,
      }
    : getGuestCartSummary();

  const addMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const res = await api.post('/cart/items', { productId, quantity });
      return res.data.data as CartSummary;
    },
    onSuccess: (next) => {
      queryClient.setQueryData(CART_QUERY_KEY, next);
      toast.success('Added to bag');
      setCartDrawerOpen(true);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Could not add item to bag'));
    },
  });

  // Optimistic update for quantity changes with automatic rollback & toast on failure
  const updateQtyMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const res = await api.patch(`/cart/items/${productId}`, { quantity });
      return res.data.data as CartSummary;
    },
    onMutate: async ({ productId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData<CartSummary>(CART_QUERY_KEY);
      if (previous) {
        const items = previous.items.map((item) =>
          item.productId === productId
            ? { ...item, quantity, lineTotalCents: item.priceCents * quantity }
            : item
        );
        const subtotalCents = items.reduce((s, i) => s + i.lineTotalCents, 0);
        const shippingCents =
          subtotalCents <= 0
            ? 0
            : subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
            ? 0
            : STANDARD_SHIPPING_CENTS;
        queryClient.setQueryData<CartSummary>(CART_QUERY_KEY, {
          items,
          itemCount: items.reduce((s, i) => s + i.quantity, 0),
          subtotalCents,
          shippingCents,
          totalCents: subtotalCents + shippingCents,
        });
      }
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(CART_QUERY_KEY, ctx.previous);
      }
      toast.error(getApiErrorMessage(err, 'Could not update quantity — restored previous count'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (productId: string) => {
      const res = await api.delete(`/cart/items/${productId}`);
      return res.data.data as CartSummary;
    },
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData<CartSummary>(CART_QUERY_KEY);
      if (previous) {
        const items = previous.items.filter((i) => i.productId !== productId);
        const subtotalCents = items.reduce((s, i) => s + i.lineTotalCents, 0);
        const shippingCents =
          subtotalCents <= 0
            ? 0
            : subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
            ? 0
            : STANDARD_SHIPPING_CENTS;
        queryClient.setQueryData<CartSummary>(CART_QUERY_KEY, {
          items,
          itemCount: items.reduce((s, i) => s + i.quantity, 0),
          subtotalCents,
          shippingCents,
          totalCents: subtotalCents + shippingCents,
        });
      }
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(CART_QUERY_KEY, ctx.previous);
      }
      toast.error(getApiErrorMessage(err, 'Could not remove item'));
    },
    onSuccess: () => {
      toast.success('Removed from bag');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    },
  });

  const addToCart = (product: Product, quantity = 1) => {
    if (product.stock <= 0) {
      toast.error('This product is out of stock');
      return;
    }
    if (user) {
      addMutation.mutate({ productId: product.id, quantity });
    } else {
      const existing = guestCart.find((i) => i.productId === product.id);
      if ((existing?.quantity ?? 0) + quantity > product.stock) {
        toast.error(`Only ${product.stock} unit(s) available in stock`);
        return;
      }
      addGuestItem(product, quantity);
      toast.success('Added to bag');
      setCartDrawerOpen(true);
    }
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) return;
    if (user) {
      updateQtyMutation.mutate({ productId, quantity });
    } else {
      const item = guestCart.find((i) => i.productId === productId);
      if (item && quantity > item.stock) {
        toast.error(`Only ${item.stock} unit(s) available in stock`);
        return;
      }
      updateGuestQty(productId, quantity);
    }
  };

  const removeItem = (productId: string) => {
    if (user) {
      removeMutation.mutate(productId);
    } else {
      removeGuestItem(productId);
      toast.success('Removed from bag');
    }
  };

  const clearCartLocal = () => {
    clearGuestCart();
    if (user) {
      queryClient.setQueryData(CART_QUERY_KEY, {
        items: [],
        itemCount: 0,
        subtotalCents: 0,
        shippingCents: 0,
        totalCents: 0,
      });
    }
  };

  return {
    cart,
    isLoading: Boolean(user && serverCartQuery.isLoading),
    isError: Boolean(user && serverCartQuery.isError),
    addToCart,
    updateQuantity,
    removeItem,
    clearCartLocal,
    isAdding: addMutation.isPending,
    refetch: serverCartQuery.refetch,
  };
}

export function useWishlist() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const query = useQuery<{ productIds: string[]; products: Product[] }>({
    queryKey: ['wishlist'],
    queryFn: async () => {
      const res = await api.get('/wishlist');
      return res.data.data;
    },
    enabled: Boolean(user),
  });

  const toggleMutation = useMutation({
    mutationFn: async (productId: string) => {
      const res = await api.post(`/wishlist/${productId}/toggle`);
      return res.data.data as { saved: boolean; productIds: string[] };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success(data.saved ? 'Saved to wishlist' : 'Removed from wishlist');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Could not update wishlist'));
    },
  });

  const isSaved = (productId: string) =>
    Boolean(query.data?.productIds.includes(productId));

  const toggle = (productId: string) => {
    if (!user) {
      toast.error('Please sign in to save items to your wishlist');
      return;
    }
    toggleMutation.mutate(productId);
  };

  return {
    wishlistProducts: query.data?.products ?? [],
    productIds: query.data?.productIds ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isSaved,
    toggle,
    refetch: query.refetch,
  };
}
