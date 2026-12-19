import { Router } from 'express';
import { categoryController, productController } from '../controllers/catalog.controller.ts';
import { requireAuth, requireRole } from '../middlewares/auth.ts';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.ts';
import {
  createProductSchema,
  idParamSchema,
  productQuerySchema,
  restockProductSchema,
  updateProductSchema,
} from '../validators/schemas.ts';

export const categoryRouter = Router();
categoryRouter.get('/', categoryController.list);

export const productRouter = Router();

// Admin product routes (mounted before /:id so Express matches static paths first)
productRouter.get(
  '/admin/all',
  requireAuth,
  requireRole('admin'),
  validateQuery(productQuerySchema),
  productController.listAdmin
);
productRouter.post(
  '/admin',
  requireAuth,
  requireRole('admin'),
  validateBody(createProductSchema),
  productController.create
);
productRouter.patch(
  '/admin/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  validateBody(updateProductSchema),
  productController.update
);
productRouter.patch(
  '/admin/:id/restock',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  validateBody(restockProductSchema),
  productController.restock
);
productRouter.delete(
  '/admin/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  productController.remove
);
productRouter.post(
  '/admin/:id/restore',
  requireAuth,
  requireRole('admin'),
  validateParams(idParamSchema),
  productController.restore
);

// Public catalog routes
productRouter.get('/', validateQuery(productQuerySchema), productController.list);
productRouter.get('/:id', productController.getByIdOrSlug);
