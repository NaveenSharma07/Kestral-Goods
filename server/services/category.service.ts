import { db } from '../db/store.ts';
import type { Category } from '../types/index.ts';
import { cache } from '../utils/cache.ts';

const CACHE_KEY = 'categories:all';

export const categoryService = {
  list(): Array<Category & { productCount: number }> {
    const cached = cache.get<Array<Category & { productCount: number }>>(CACHE_KEY);
    if (cached) return cached;

    const snapshot = db.read();
    const result = snapshot.categories.map((cat) => ({
      ...cat,
      productCount: snapshot.products.filter(
        (p) => p.categoryId === cat.id && !p.isDeleted
      ).length,
    }));

    cache.set(CACHE_KEY, result, 120_000);
    return result;
  },

  invalidate(): void {
    cache.invalidatePrefix('categories:');
  },
};
