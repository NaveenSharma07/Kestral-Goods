const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function formatMoney(cents: number): string {
  return priceFormatter.format(cents / 100);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = (err as { response?: { data?: { message?: string } } }).response;
    if (resp?.data?.message) return resp.data.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function safeImageSrc(src: string | undefined): string {
  if (!src) return '/src/assets/images/category_desk_objects_1797656511905.jpg';
  if (src.startsWith('/src/assets/images/') || src.startsWith('/assets/')) return src;
  try {
    const u = new URL(src);
    if (u.protocol === 'https:' || u.protocol === 'http:') return src;
  } catch {
    // fallback below
  }
  return '/src/assets/images/category_desk_objects_1797656511905.jpg';
}

export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
export const STANDARD_SHIPPING_CENTS = 1200;
