import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middlewares/auth.ts';
import { cartService } from '../services/cart.service.ts';
import { couponService } from '../services/coupon.service.ts';
import { orderService } from '../services/order.service.ts';
import { paymentService } from '../services/payment.service.ts';
import { asyncHandler } from '../utils/errors.ts';

export const cartController = {
  get: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, data: cartService.getCart(req.user!.sub) });
  }),

  addItem: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await cartService.addItem(
      req.user!.sub,
      req.body.productId,
      req.body.quantity
    );
    res.json({ success: true, data });
  }),

  updateItem: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await cartService.updateItem(
      req.user!.sub,
      String(req.params.productId),
      req.body.quantity
    );
    res.json({ success: true, data });
  }),

  removeItem: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await cartService.removeItem(
      req.user!.sub,
      String(req.params.productId)
    );
    res.json({ success: true, data });
  }),

  merge: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await cartService.mergeGuestCart(req.user!.sub, req.body.items);
    res.json({ success: true, data });
  }),

  clear: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await cartService.clear(req.user!.sub);
    res.json({ success: true, data });
  }),
};

export const couponController = {
  listActive: asyncHandler(async (_req, res: Response) => {
    res.json({ success: true, data: couponService.listActive() });
  }),

  validate: asyncHandler(async (req, res: Response) => {
    const data = couponService.validateForSubtotal(req.body.code, req.body.subtotalCents);
    res.json({ success: true, data });
  }),
};

export const orderController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const order = await orderService.createFromCart(req.user!.sub, req.body);
    res.status(201).json({ success: true, data: order });
  }),

  listMine: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orders = orderService.listForUser(req.user!.sub);
    res.json({ success: true, data: orders });
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const order = orderService.getById(
      String(req.params.id),
      req.user!.sub,
      req.user!.role === 'admin'
    );
    res.json({ success: true, data: order });
  }),

  cancel: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const order = await orderService.cancelOrder(
      String(req.params.id),
      req.user!.sub,
      req.user!.role === 'admin',
      req.body?.reason
    );
    res.json({ success: true, data: order });
  }),
};

export const paymentController = {
  createIntent: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = paymentService.createPaymentIntent(req.body.orderId, req.user!.sub);
    res.json({ success: true, data });
  }),

  confirmTest: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await paymentService.confirmTestPayment(
      req.body.orderId,
      req.user!.sub,
      req.body.cardNumber,
      req.body.outcome
    );
    res.json({ success: true, data });
  }),

  webhook: asyncHandler(async (req, res: Response) => {
    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body), 'utf8');
    const sig = req.headers['stripe-signature'] as string | undefined;
    const result = await paymentService.handleWebhookEvent(rawBody, sig);
    res.json(result);
  }),
};
