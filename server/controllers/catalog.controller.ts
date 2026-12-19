import type { Request, Response } from 'express';
import { categoryService } from '../services/category.service.ts';
import { productService, type ProductFilterQuery } from '../services/product.service.ts';
import { asyncHandler } from '../utils/errors.ts';

export const categoryController = {
  list: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: categoryService.list() });
  }),
};

export const productController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const query = (req as Request & { validatedQuery: ProductFilterQuery }).validatedQuery;
    const data = productService.list(query, false);
    res.json({ success: true, data });
  }),

  listAdmin: asyncHandler(async (req: Request, res: Response) => {
    const query = (req as Request & { validatedQuery: ProductFilterQuery }).validatedQuery;
    const data = productService.list({ ...query, limit: query.limit ?? 100 }, true);
    res.json({ success: true, data });
  }),

  getByIdOrSlug: asyncHandler(async (req: Request, res: Response) => {
    const data = productService.getByIdOrSlug(String(req.params.id));
    res.json({ success: true, data });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.create(req.body);
    res.status(201).json({ success: true, data: product });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.update(String(req.params.id), req.body);
    res.json({ success: true, data: product });
  }),

  restock: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.restock(String(req.params.id), req.body.stock);
    res.json({ success: true, data: product });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await productService.softDelete(String(req.params.id));
    res.json({ success: true, message: 'Product archived successfully' });
  }),

  restore: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.restore(String(req.params.id));
    res.json({ success: true, data: product });
  }),
};
