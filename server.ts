import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { ORDER_EXPIRY_CHECK_INTERVAL_MS } from './server/config/constants.ts';
import { env, isProd } from './server/config/env.ts';
import { paymentController } from './server/controllers/commerce.controller.ts';
import { seedIfEmpty } from './server/db/seed.ts';
import { errorHandler } from './server/middlewares/errorHandler.ts';
import authRouter from './server/routes/auth.routes.ts';
import { categoryRouter, productRouter } from './server/routes/catalog.routes.ts';
import {
  cartRouter,
  couponRouter,
  orderRouter,
  paymentRouter,
} from './server/routes/commerce.routes.ts';
import {
  adminRouter,
  reviewRouter,
  wishlistRouter,
} from './server/routes/community.routes.ts';
import { orderService } from './server/services/order.service.ts';
import { logger } from './server/utils/logger.ts';
import { sanitizeObject } from './server/utils/security.ts';

async function bootstrap() {
  // Initialize & seed database on first boot
  seedIfEmpty();

  const app = express();
  app.set('trust proxy', 1);

  // Security headers (relaxed CSP only to allow Vite preview/fonts in iframe)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // Dynamic CORS allow-list (never wildcard with credentials)
  const allowList = new Set([
    env.APP_URL,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...env.CORS_ORIGINS,
  ]);
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || allowList.has(origin)) {
          return cb(null, true);
        }
        try {
          const parsed = new URL(origin);
          if (parsed.hostname.endsWith('.run.app')) {
            return cb(null, true);
          }
        } catch {
          // fall through to reject
        }
        cb(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(cookieParser());

  // Mount Stripe raw-body webhook BEFORE express.json() so HMAC signature verifies exact payload bytes
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    paymentController.webhook
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));

  // Sanitize incoming payloads against operator injection
  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }
    if (req.query && typeof req.query === 'object') {
      for (const [key, val] of Object.entries(req.query)) {
        if (key.startsWith('$') || key.includes('.')) {
          delete req.query[key];
        } else if (val && typeof val === 'object') {
          req.query[key] = sanitizeObject(val) as typeof val;
        }
      }
    }
    next();
  });

  // Health & API documentation endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok', uptimeSeconds: Math.round(process.uptime()) } });
  });

  app.get('/api/docs/openapi.json', (_req, res) => {
    const specPath = path.resolve(process.cwd(), 'server/docs/openapi.json');
    res.type('application/json').send(fs.readFileSync(specPath, 'utf-8'));
  });

  // API routers
  app.use('/api/auth', authRouter);
  app.use('/api/categories', categoryRouter);
  app.use('/api/products', productRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/coupons', couponRouter);
  app.use('/api/orders', orderRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/reviews', reviewRouter);
  app.use('/api/wishlist', wishlistRouter);
  app.use('/api/admin', adminRouter);

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ success: false, message: 'API endpoint not found' });
  });

  // Centralized error handler
  app.use(errorHandler);

  // Mount Vite middleware in dev or static dist/ in production
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Schedule automatic cancellation of orders pending > 30 minutes
  setInterval(() => {
    orderService.expirePendingOrders().catch((err) => {
      logger.error('Pending order expiry sweep failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    });
  }, ORDER_EXPIRY_CHECK_INTERVAL_MS).unref();

  app.listen(env.PORT, '0.0.0.0', () => {
    logger.info('Kestrel Goods server listening', { port: env.PORT, env: env.NODE_ENV });
  });
}

bootstrap().catch((err) => {
  logger.error('Fatal server startup error', {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
