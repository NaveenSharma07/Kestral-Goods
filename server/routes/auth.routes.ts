import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from '../controllers/auth.controller.ts';
import { requireAuth, verifyCookieOrigin } from '../middlewares/auth.ts';
import { validateBody } from '../middlewares/validate.ts';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/schemas.ts';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in a few minutes.',
  },
});

router.post('/register', authLimiter, validateBody(registerSchema), authController.register);
router.post('/login', authLimiter, validateBody(loginSchema), authController.login);
router.post('/refresh', verifyCookieOrigin, authController.refresh);
router.post('/logout', verifyCookieOrigin, authController.logout);

router.get('/me', requireAuth, authController.me);
router.patch('/profile', requireAuth, validateBody(updateProfileSchema), authController.updateProfile);
router.post(
  '/change-password',
  requireAuth,
  validateBody(changePasswordSchema),
  authController.changePassword
);

export default router;
