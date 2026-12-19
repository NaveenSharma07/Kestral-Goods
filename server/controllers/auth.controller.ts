import type { Response } from 'express';
import { REFRESH_COOKIE_NAME } from '../config/constants.ts';
import type { AuthenticatedRequest } from '../middlewares/auth.ts';
import {
  authService,
  clearRefreshCookie,
  setRefreshCookie,
} from '../services/auth.service.ts';
import { asyncHandler } from '../utils/errors.ts';

export const authController = {
  register: asyncHandler(async (req, res: Response) => {
    const { user, accessToken, refreshToken } = await authService.register(req.body);
    setRefreshCookie(res, refreshToken);
    res.status(201).json({ success: true, data: { user, accessToken } });
  }),

  login: asyncHandler(async (req, res: Response) => {
    const { user, accessToken, refreshToken } = await authService.login(req.body);
    setRefreshCookie(res, refreshToken);
    res.json({ success: true, data: { user, accessToken } });
  }),

  refresh: asyncHandler(async (req, res: Response) => {
    const presented = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const { user, accessToken, refreshToken } = await authService.refresh(presented);
    setRefreshCookie(res, refreshToken);
    res.json({ success: true, data: { user, accessToken } });
  }),

  logout: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const presented = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await authService.logout(req.user?.sub, presented);
    clearRefreshCookie(res);
    res.json({ success: true, message: 'Signed out successfully' });
  }),

  me: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = authService.getProfile(req.user!.sub);
    res.json({ success: true, data: { user } });
  }),

  updateProfile: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await authService.updateProfile(req.user!.sub, req.body);
    res.json({ success: true, data: { user } });
  }),

  changePassword: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await authService.changePassword(req.user!.sub, req.body);
    res.json({ success: true, message: 'Password updated successfully' });
  }),
};
