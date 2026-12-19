import crypto from 'crypto';
import { db } from '../db/store.ts';
import type { Product } from '../types/index.ts';
import { cache } from '../utils/cache.ts';
import { AppError } from '../utils/errors.ts';
import { slugify } from '../utils/security.ts';
import { categoryService } from './category.service.ts';

export interface ProductFilterQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: 'true' | 'false';
  featured?: 'true' | 'false';
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'rating';
  page?: number;
  limit?: number;
}

export const productService = {
  invalidateCache(): void {
    cache.invalidatePrefix('products:');
    categoryService.invalidate();
  },

  list(query: ProductFilterQuery, includeDeleted = false) {
    const cacheKey = `products:list:${includeDeleted}:${JSON.stringify(query)}`;
    if (!includeDeleted) {
      const hit = cache.get<ReturnType<typeof this._queryProducts>>(cacheKey);
      if (hit) return hit;
    }

    const result = this._queryProducts(query, includeDeleted);
    if (!includeDeleted) {
      cache.set(cacheKey, result, 30_000);
    }
    return result;
  },

  _queryProducts(query: ProductFilterQuery, includeDeleted: boolean) {
    const snapshot = db.read();
    const categoriesById = new Map(snapshot.categories.map((c) => [c.id, c]));
    const categoriesBySlug = new Map(snapshot.categories.map((c) => [c.slug, c]));

    let items = snapshot.products.filter((p) => (includeDeleted ? true : !p.isDeleted));

    if (query.search) {
      const q = query.search.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    if (query.category) {
      const matchedCat =
        categoriesBySlug.get(query.category) || categoriesById.get(query.category);
      items = matchedCat
        ? items.filter((p) => p.categoryId === matchedCat.id)
        : [];
    }

    if (query.minPrice !== undefined) {
      items = items.filter((p) => p.priceCents >= query.minPrice!);
    }

    if (query.maxPrice !== undefined) {
      items = items.filter((p) => p.priceCents <= query.maxPrice!);
    }

    if (query.minRating !== undefined && query.minRating > 0) {
      items = items.filter((p) => p.avgRating >= query.minRating!);
    }

    if (query.inStock === 'true') {
      items = items.filter((p) => p.stock > 0);
    } else if (query.inStock === 'false') {
      items = items.filter((p) => p.stock === 0);
    }

    if (query.featured === 'true') {
      items = items.filter((p) => p.featured);
    }

    switch (query.sort) {
      case 'price_asc':
        items.sort((a, b) => a.priceCents - b.priceCents);
        break;
      case 'price_desc':
        items.sort((a, b) => b.priceCents - a.priceCents);
        break;
      case 'rating':
        items.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
        break;
      case 'newest':
      default:
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
    }

    const total = items.length;
    const limit = query.limit ?? 12;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(query.page ?? 1, totalPages);
    const start = (page - 1) * limit;
    const paged = items.slice(start, start + limit).map((p) => ({
      ...p,
      category: categoriesById.get(p.categoryId) ?? null,
    }));

    return {
      items: paged,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  },

  getByIdOrSlug(idOrSlug: string) {
    const snapshot = db.read();
    const product = snapshot.products.find(
      (p) => !p.isDeleted && (p.id === idOrSlug || p.slug === idOrSlug)
    );
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const category = snapshot.categories.find((c) => c.id === product.categoryId) ?? null;
    const related = snapshot.products
      .filter((p) => !p.isDeleted && p.categoryId === product.categoryId && p.id !== product.id)
      .slice(0, 4)
      .map((p) => ({ ...p, category }));
    const reviews = snapshot.reviews
      .filter((r) => r.productId === product.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      product: { ...product, category },
      related,
      reviews,
    };
  },

  async create(input: {
    name: string;
    slug?: string;
    description: string;
    priceCents: number;
    categoryId: string;
    images: string[];
    stock: number;
    sku: string;
    featured?: boolean;
    specs?: Record<string, string>;
  }) {
    const created = await db.withTransaction((draft) => {
      if (!draft.categories.some((c) => c.id === input.categoryId)) {
        throw new AppError('Selected category does not exist', 400);
      }

      const skuUpper = input.sku.toUpperCase();
      if (draft.products.some((p) => p.sku.toUpperCase() === skuUpper && !p.isDeleted)) {
        throw new AppError('A product with this SKU already exists', 409);
      }

      const baseSlug = slugify(input.slug || input.name);
      let finalSlug = baseSlug || `product-${Date.now()}`;
      let suffix = 2;
      while (draft.products.some((p) => p.slug === finalSlug)) {
        finalSlug = `${baseSlug}-${suffix++}`;
      }

      const now = new Date().toISOString();
      const product: Product = {
        id: `prd-${crypto.randomUUID().slice(0, 8)}`,
        name: input.name,
        slug: finalSlug,
        description: input.description,
        priceCents: input.priceCents,
        categoryId: input.categoryId,
        images: input.images,
        stock: input.stock,
        sku: skuUpper,
        specs: input.specs ?? {},
        featured: Boolean(input.featured),
        avgRating: 0,
        reviewCount: 0,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      };
      draft.products.push(product);
      return product;
    });

    this.invalidateCache();
    return created;
  },

  async update(
    id: string,
    input: Partial<{
      name: string;
      slug: string;
      description: string;
      priceCents: number;
      categoryId: string;
      images: string[];
      stock: number;
      sku: string;
      featured: boolean;
      specs: Record<string, string>;
    }>
  ) {
    const updated = await db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === id);
      if (!product) throw new AppError('Product not found', 404);

      if (input.categoryId && !draft.categories.some((c) => c.id === input.categoryId)) {
        throw new AppError('Selected category does not exist', 400);
      }

      if (input.sku) {
        const skuUpper = input.sku.toUpperCase();
        if (
          draft.products.some(
            (p) => p.id !== id && !p.isDeleted && p.sku.toUpperCase() === skuUpper
          )
        ) {
          throw new AppError('Another product already uses this SKU', 409);
        }
        product.sku = skuUpper;
      }

      if (input.name !== undefined) product.name = input.name;
      if (input.slug !== undefined) {
        const nextSlug = slugify(input.slug);
        if (draft.products.some((p) => p.id !== id && p.slug === nextSlug)) {
          throw new AppError('Another product already uses this slug', 409);
        }
        product.slug = nextSlug;
      }
      if (input.description !== undefined) product.description = input.description;
      if (input.priceCents !== undefined) product.priceCents = input.priceCents;
      if (input.categoryId !== undefined) product.categoryId = input.categoryId;
      if (input.images !== undefined) product.images = input.images;
      if (input.stock !== undefined) product.stock = input.stock;
      if (input.featured !== undefined) product.featured = input.featured;
      if (input.specs !== undefined) product.specs = input.specs;
      product.updatedAt = new Date().toISOString();
      return product;
    });

    this.invalidateCache();
    return updated;
  },

  async restock(id: string, stock: number) {
    const updated = await db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === id && !p.isDeleted);
      if (!product) throw new AppError('Product not found', 404);
      product.stock = stock;
      product.updatedAt = new Date().toISOString();
      return product;
    });
    this.invalidateCache();
    return updated;
  },

  async softDelete(id: string) {
    await db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === id && !p.isDeleted);
      if (!product) throw new AppError('Product not found', 404);
      product.isDeleted = true;
      product.updatedAt = new Date().toISOString();
    });
    this.invalidateCache();
  },

  async restore(id: string) {
    const restored = await db.withTransaction((draft) => {
      const product = draft.products.find((p) => p.id === id && p.isDeleted);
      if (!product) throw new AppError('Deleted product not found', 404);
      product.isDeleted = false;
      product.updatedAt = new Date().toISOString();
      return product;
    });
    this.invalidateCache();
    return restored;
  },
};
