import { create } from 'zustand';
import type { CartItemView, Product } from '../types';
import { FREE_SHIPPING_THRESHOLD_CENTS, STANDARD_SHIPPING_CENTS } from '../lib/format';

const GUEST_CART_KEY = 'kestrel_guest_cart_v1';

interface StoredGuestItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  image: string;
  priceCents: number;
  stock: number;
  quantity: number;
}

function loadGuestCart(): StoredGuestItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items: StoredGuestItem[]): void {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota failures
  }
}

interface UIState {
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  guestCart: StoredGuestItem[];
  addGuestItem: (product: Product, quantity: number) => void;
  updateGuestQty: (productId: string, quantity: number) => void;
  removeGuestItem: (productId: string) => void;
  clearGuestCart: () => void;
  getGuestCartSummary: () => {
    items: CartItemView[];
    itemCount: number;
    subtotalCents: number;
    shippingCents: number;
    totalCents: number;
  };
}

export const useUIStore = create<UIState>((set, get) => ({
  cartDrawerOpen: false,
  setCartDrawerOpen: (cartDrawerOpen) => set({ cartDrawerOpen }),
  guestCart: loadGuestCart(),
  addGuestItem: (product, quantity) => {
    const current = get().guestCart;
    const existing = current.find((i) => i.productId === product.id);
    const nextQty = Math.min(product.stock, (existing?.quantity ?? 0) + quantity);
    if (nextQty <= 0) return;

    const updated = existing
      ? current.map((i) =>
          i.productId === product.id ? { ...i, quantity: nextQty, stock: product.stock } : i
        )
      : [
          ...current,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            sku: product.sku,
            image: product.images[0] || '',
            priceCents: product.priceCents,
            stock: product.stock,
            quantity: nextQty,
          },
        ];
    saveGuestCart(updated);
    set({ guestCart: updated });
  },
  updateGuestQty: (productId, quantity) => {
    const updated = get().guestCart.map((i) =>
      i.productId === productId
        ? { ...i, quantity: Math.max(1, Math.min(i.stock, quantity)) }
        : i
    );
    saveGuestCart(updated);
    set({ guestCart: updated });
  },
  removeGuestItem: (productId) => {
    const updated = get().guestCart.filter((i) => i.productId !== productId);
    saveGuestCart(updated);
    set({ guestCart: updated });
  },
  clearGuestCart: () => {
    saveGuestCart([]);
    set({ guestCart: [] });
  },
  getGuestCartSummary: () => {
    const items: CartItemView[] = get().guestCart.map((i) => ({
      ...i,
      lineTotalCents: i.priceCents * i.quantity,
    }));
    const subtotalCents = items.reduce((s, i) => s + i.lineTotalCents, 0);
    const shippingCents =
      subtotalCents <= 0
        ? 0
        : subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
        ? 0
        : STANDARD_SHIPPING_CENTS;
    return {
      items,
      itemCount: items.reduce((s, i) => s + i.quantity, 0),
      subtotalCents,
      shippingCents,
      totalCents: subtotalCents + shippingCents,
    };
  },
}));
