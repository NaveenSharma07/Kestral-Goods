import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middlewares/auth.ts';
import { adminService } from '../services/admin.service.ts';
import { orderService } from '../services/order.service.ts';
import { reviewService } from '../services/review.service.ts';
import { wishlistService } from '../services/wishlist.service.ts';
import type { OrderStatus } from '../types/index.ts';
import { asyncHandler } from '../utils/errors.ts';

export const reviewController = {
  listForProduct: asyncHandler(async (req: Request, res: Response) => {
    const reviews = reviewService.listForProduct(String(req.params.productId));
    res.json({ success: true, data: reviews });
  }),

  eligibility: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = reviewService.canUserReview(req.user!.sub, String(req.params.productId));
    res.json({ success: true, data });
  }),

  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const review = await reviewService.create(
      req.user!.sub,
      String(req.params.productId),
      req.body
    );
    res.status(201).json({ success: true, data: review });
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const review = await reviewService.update(
      String(req.params.reviewId),
      req.user!.sub,
      req.body
    );
    res.json({ success: true, data: review });
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await reviewService.remove(
      String(req.params.reviewId),
      req.user!.sub,
      req.user!.role === 'admin'
    );
    res.json({ success: true, message: 'Review deleted' });
  }),
};

export const wishlistController = {
  get: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, data: wishlistService.getWishlist(req.user!.sub) });
  }),

  toggle: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await wishlistService.toggle(req.user!.sub, String(req.params.productId));
    res.json({ success: true, data });
  }),
};

export const adminController = {
  dashboard: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: adminService.getDashboard() });
  }),

  listOrders: asyncHandler(async (req: Request, res: Response) => {
    const query = (
      req as Request & {
        validatedQuery: { status?: OrderStatus; fromDate?: string; toDate?: string };
      }
    ).validatedQuery;
    res.json({ success: true, data: adminService.listOrders(query) });
  }),

  updateOrderStatus: asyncHandler(async (req: Request, res: Response) => {
    const order = await orderService.updateStatusByAdmin(
      String(req.params.id),
      req.body.status
    );
    res.json({ success: true, data: order });
  }),

  listUsers: asyncHandler(async (_req: Request, res: Response) => {
    res.json({ success: true, data: adminService.listUsers() });
  }),

  setUserActive: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await adminService.setUserActive(
      String(req.params.id),
      req.user!.sub,
      req.body.isActive
    );
    res.json({ success: true, data: user });
  }),
};
