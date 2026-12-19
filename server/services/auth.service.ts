import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import type { Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  ACCESS_TOKEN_TTL,
  REFRESH_COOKIE_MAX_AGE_MS,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_TTL,
} from '../config/constants.ts';
import { env } from '../config/env.ts';
import { db } from '../db/store.ts';
import type { Address, CartItem, PublicUser, User } from '../types/index.ts';
import { AppError } from '../utils/errors.ts';

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _ph, refreshTokenHash: _rt, ...safe } = user;
  return safe;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signAccessToken(user: User): string {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TOKEN_TTL }
  );
}

function signRefreshToken(user: User): string {
  return jwt.sign(
    { sub: user.id, jti: crypto.randomUUID() },
    env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_TTL }
  );
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    path: '/api/auth',
  });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/api/auth',
  });
}

function mergeCartItemsIntoDraft(
  draft: ReturnType<typeof db.read>,
  userId: string,
  guestItems?: CartItem[]
): void {
  if (!guestItems || guestItems.length === 0) return;
  let cart = draft.carts.find((c) => c.userId === userId);
  if (!cart) {
    cart = { userId, items: [], updatedAt: new Date().toISOString() };
    draft.carts.push(cart);
  }
  for (const incoming of guestItems) {
    const product = draft.products.find((p) => p.id === incoming.productId && !p.isDeleted);
    if (!product || product.stock <= 0) continue;
    const existing = cart.items.find((i) => i.productId === incoming.productId);
    const nextQty = Math.min(product.stock, (existing?.quantity ?? 0) + incoming.quantity);
    if (existing) {
      existing.quantity = nextQty;
    } else if (nextQty > 0) {
      cart.items.push({ productId: incoming.productId, quantity: nextQty });
    }
  }
  cart.updatedAt = new Date().toISOString();
}

export const authService = {
  async register(input: {
    name: string;
    email: string;
    password: string;
    guestCart?: CartItem[];
  }) {
    const emailNormalized = input.email.toLowerCase();
    const passwordHash = await bcrypt.hash(input.password, 10);

    return db.withTransaction((draft) => {
      if (draft.users.some((u) => u.email.toLowerCase() === emailNormalized)) {
        throw new AppError('An account with this email already exists', 409);
      }

      const now = new Date().toISOString();
      const user: User = {
        id: `usr-${crypto.randomUUID()}`,
        name: input.name,
        email: emailNormalized,
        passwordHash,
        role: 'customer',
        address: null,
        isActive: true,
        refreshTokenHash: null,
        createdAt: now,
        updatedAt: now,
      };

      const refreshToken = signRefreshToken(user);
      user.refreshTokenHash = hashToken(refreshToken);
      draft.users.push(user);

      mergeCartItemsIntoDraft(draft, user.id, input.guestCart);

      const accessToken = signAccessToken(user);
      return {
        user: toPublicUser(user),
        accessToken,
        refreshToken,
      };
    });
  },

  async login(input: {
    email: string;
    password: string;
    guestCart?: CartItem[];
  }) {
    const emailNormalized = input.email.toLowerCase();
    const snapshot = db.read();
    const candidate = snapshot.users.find((u) => u.email.toLowerCase() === emailNormalized);

    if (!candidate) {
      throw new AppError('Invalid email or password', 401);
    }
    if (!candidate.isActive) {
      throw new AppError('This account has been deactivated. Please contact support.', 403);
    }

    const match = await bcrypt.compare(input.password, candidate.passwordHash);
    if (!match) {
      throw new AppError('Invalid email or password', 401);
    }

    return db.withTransaction((draft) => {
      const user = draft.users.find((u) => u.id === candidate.id);
      if (!user || !user.isActive) {
        throw new AppError('Account is unavailable', 403);
      }

      const refreshToken = signRefreshToken(user);
      user.refreshTokenHash = hashToken(refreshToken);
      user.updatedAt = new Date().toISOString();

      mergeCartItemsIntoDraft(draft, user.id, input.guestCart);

      const accessToken = signAccessToken(user);
      return {
        user: toPublicUser(user),
        accessToken,
        refreshToken,
      };
    });
  },

  async refresh(presentedToken: string | undefined) {
    if (!presentedToken) {
      throw new AppError('Refresh token missing', 401);
    }

    let decoded: { sub: string };
    try {
      decoded = jwt.verify(presentedToken, env.JWT_REFRESH_SECRET) as { sub: string };
    } catch {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    const presentedHash = hashToken(presentedToken);

    return db.withTransaction((draft) => {
      const user = draft.users.find((u) => u.id === decoded.sub);
      if (!user || !user.isActive) {
        throw new AppError('Account inactive or not found', 401);
      }

      // Token rotation check: reuse of an old token revokes the active session
      if (!user.refreshTokenHash || user.refreshTokenHash !== presentedHash) {
        user.refreshTokenHash = null;
        throw new AppError('Refresh token has been rotated or revoked', 401);
      }

      const nextRefreshToken = signRefreshToken(user);
      user.refreshTokenHash = hashToken(nextRefreshToken);
      user.updatedAt = new Date().toISOString();

      const accessToken = signAccessToken(user);
      return {
        user: toPublicUser(user),
        accessToken,
        refreshToken: nextRefreshToken,
      };
    });
  },

  async logout(userId?: string, presentedToken?: string) {
    await db.withTransaction((draft) => {
      let target: User | undefined;
      if (userId) {
        target = draft.users.find((u) => u.id === userId);
      } else if (presentedToken) {
        const presentedHash = hashToken(presentedToken);
        target = draft.users.find((u) => u.refreshTokenHash === presentedHash);
      }
      if (target) {
        target.refreshTokenHash = null;
        target.updatedAt = new Date().toISOString();
      }
    });
  },

  getProfile(userId: string): PublicUser {
    const user = db.read().users.find((u) => u.id === userId);
    if (!user) throw new AppError('User not found', 404);
    return toPublicUser(user);
  },

  async updateProfile(userId: string, input: { name?: string; address?: Address | null }) {
    return db.withTransaction((draft) => {
      const user = draft.users.find((u) => u.id === userId);
      if (!user) throw new AppError('User not found', 404);
      if (input.name !== undefined) user.name = input.name;
      if (input.address !== undefined) user.address = input.address;
      user.updatedAt = new Date().toISOString();
      return toPublicUser(user);
    });
  },

  async changePassword(userId: string, input: { currentPassword: string; newPassword: string }) {
    const snapshot = db.read();
    const user = snapshot.users.find((u) => u.id === userId);
    if (!user) throw new AppError('User not found', 404);

    const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect', 400, {
        currentPassword: ['Current password is incorrect'],
      });
    }

    const nextHash = await bcrypt.hash(input.newPassword, 10);
    await db.withTransaction((draft) => {
      const target = draft.users.find((u) => u.id === userId);
      if (!target) throw new AppError('User not found', 404);
      target.passwordHash = nextHash;
      target.updatedAt = new Date().toISOString();
    });
  },
};
