import { Router } from 'express';
import {
  cartController,
  couponController,
  orderController,
  paymentController,
} from '../controllers/commerce.controller.ts';
import { requireAuth } from '../middlewares/auth.ts';
import { validateBody, validateParams } from '../middlewares/validate.ts';
import {
  cancelOrderSchema,
  cartItemSchema,
  confirmTestPaymentSchema,
  couponValidateSchema,
  createOrderSchema,
  createPaymentIntentSchema,
  idParamSchema,
  mergeCartSchema,
  updateCartItemSchema,
} from '../validators/schemas.ts';

export const cartRouter = Router();
cartRouter.use(requireAuth);
cartRouter.get('/', cartController.get);
cartRouter.post('/items', validateBody(cartItemSchema), cartController.addItem);
cartRouter.patch('/items/:productId', validateBody(updateCartItemSchema), cartController.updateItem);
cartRouter.delete('/items/:productId', cartController.removeItem);
cartRouter.post('/merge', validateBody(mergeCartSchema), cartController.merge);
cartRouter.delete('/', cartController.clear);

export const couponRouter = Router();
couponRouter.get('/', couponController.listActive);
couponRouter.post('/validate', validateBody(couponValidateSchema), couponController.validate);

export const orderRouter = Router();
orderRouter.use(requireAuth);
orderRouter.post('/', validateBody(createOrderSchema), orderController.create);
orderRouter.get('/', orderController.listMine);
orderRouter.get('/:id', validateParams(idParamSchema), orderController.getById);
orderRouter.post(
  '/:id/cancel',
  validateParams(idParamSchema),
  validateBody(cancelOrderSchema),
  orderController.cancel
);

export const paymentRouter = Router();
paymentRouter.post(
  '/intent',
  requireAuth,
  validateBody(createPaymentIntentSchema),
  paymentController.createIntent
);
paymentRouter.post(
  '/confirm-test',
  requireAuth,
  validateBody(confirmTestPaymentSchema),
  paymentController.confirmTest
);
