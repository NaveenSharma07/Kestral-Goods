import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral secure in-memory fallbacks so the app runs cleanly without manual .env setup
const fallbackAccessSecret = crypto.randomBytes(32).toString('hex');
const fallbackRefreshSecret = crypto.randomBytes(32).toString('hex');
const fallbackWebhookSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 10000),
  APP_URL: process.env.APP_URL || 'http://localhost:3000',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || fallbackAccessSecret,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || fallbackRefreshSecret,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || '',
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || fallbackWebhookSecret,
  CORS_ORIGINS: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  ADMIN_SEED_PASSWORD: process.env.ADMIN_SEED_PASSWORD || 'Admin1234!',
  CUSTOMER_SEED_PASSWORD: process.env.CUSTOMER_SEED_PASSWORD || 'Customer1234!',
} as const;

export const isProd = env.NODE_ENV === 'production';
