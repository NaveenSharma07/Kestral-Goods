import { Router } from 'express';
import {
  adminController,
  reviewController,
  wishlistController,
} from '../controllers/community.controller.ts';
import { requireAuth, requireRole } from '../middlewares/auth.ts';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.ts';
import {
  adminOrdersQuerySchema,
  idParamSchema,
  reviewSchema,
  toggleUserStatusSchema,
  updateOrderStatusSchema,
} from '../validators/schemas.ts';

export const reviewRouter = Router();
reviewRouter.get('/product/:productId', reviewController.listForProduct);
reviewRouter.get('/product/:productId/eligibility', requireAuth, reviewController.eligibility);
reviewRouter.post(
  '/product/:productId',
  requireAuth,
  validateBody(reviewSchema),
  reviewController.create
);
reviewRouter.patch('/:reviewId', requireAuth, validateBody(reviewSchema), reviewController.update);
reviewRouter.delete('/:reviewId', requireAuth, reviewController.remove);

export const wishlistRouter = Router();
wishlistRouter.use(requireAuth);
wishlistRouter.get('/', wishlistController.get);
wishlistRouter.post('/:productId/toggle', wishlistController.toggle);

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('admin'));
adminRouter.get('/dashboard', adminController.dashboard);
adminRouter.get('/orders', validateQuery(adminOrdersQuerySchema), adminController.listOrders);
adminRouter.patch(
  '/orders/:id/status',
  validateParams(idParamSchema),
  validateBody(updateOrderStatusSchema),
  adminController.updateOrderStatus
);
adminRouter.get('/users', adminController.listUsers);
adminRouter.patch(
  '/users/:id/status',
  validateParams(idParamSchema),
  validateBody(toggleUserStatusSchema),
  adminController.setUserActive
);
