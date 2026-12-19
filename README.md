# Kestrel Goods — E-Commerce Mini Store

A full-stack TypeScript e-commerce storefront and admin console built to satisfy the **E-Commerce Mini Store: Developer Task** specification.

## Architecture Overview

- **Backend (`server.ts` + `server/`)**: Layered Express API following `routes → controllers → services → db/store`, plus `middlewares`, `validators` (Zod), `utils`, and `config`.
  - **Transactional Store (`server/db/store.ts`)**: Serializes write transactions inside an async mutex with rollback-on-error and atomic file writes (`tmp` + `rename`). Concurrent checkouts for the final unit of stock execute strictly sequentially so exactly one succeeds and the second returns `409 Conflict`.
  - **Authentication**: `bcryptjs` (cost 10) password hashing, 15-minute JWT access tokens held strictly in JS memory, and rotating refresh tokens stored as SHA-256 hashes inside `HttpOnly; Secure; SameSite=None; Partitioned` cookies with CSRF origin/header validation.
  - **Security**: `helmet`, dynamic CORS allow-list, `express-rate-limit` on auth endpoints, recursive operator-injection sanitization, centralized `{ success, message, errors? }` JSON error handling, and secret-redacting structured JSON logging.
  - **Payments**: Test-mode Payment Intents plus a raw-body HMAC-SHA256 verified, idempotent webhook handler (`/api/payments/webhook`). A background scheduler automatically cancels orders left `pending` for more than 30 minutes and restores stock.
  - **Caching**: Redis-compatible TTL cache layer (`server/utils/cache.ts`) on product and category listings with automatic prefix invalidation on mutations.
- **Frontend (`src/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4.
  - **State Split**: Server state (`products`, `orders`, `cart`, `admin analytics`) managed with TanStack React Query; client state (`auth user`, in-memory access token, cart drawer, guest cart) managed with Zustand.
  - **API Client**: Single Axios instance (`src/lib/api.ts`) with Bearer injection and a single-flight `401` refresh-token rotation interceptor.
  - **Forms**: React Hook Form + Zod validation on every form.
  - **Performance**: Route-level code splitting via `React.lazy` and `Suspense`, lazy-loaded images with explicit dimensions, and zero layout-shift containers.

## Seeded Accounts & Data

On first startup, the server automatically seeds **3 users**, **3 categories** (Lighting, Audio, Desk Objects), **32 products** (including low-stock SKUs `< 5` and a single-unit SKU `KG-LGT-011` for concurrency testing), **3 coupon codes**, **6 orders**, and **4 verified reviews**.

To manually reset and re-seed the store:
```bash
npm run seed
```

- **Admin**: `admin@kestrelgoods.com` / `Admin1234!` (or `ADMIN_SEED_PASSWORD`)
- **Customer**: `maya@example.com` / `Customer1234!` (or `CUSTOMER_SEED_PASSWORD`)
- **Customer 2**: `daniel@example.com` / `Customer1234!`

## Test Payments & Coupons

- **Success card**: `4242 4242 4242 4242`
- **Decline card**: `4000 0000 0000 0002` (keeps order `pending` so retry can be demonstrated)
- **Coupons**:
  - `SAVE10` — 10% off orders ≥ $100
  - `FLAT25` — $25 off orders ≥ $150
  - `WELCOME15` — 15% off orders ≥ $50

## Environment Variables

See `.env.example` for all configurable variables (`PORT`, `APP_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CORS_ORIGINS`, `ADMIN_SEED_PASSWORD`, `CUSTOMER_SEED_PASSWORD`). If omitted locally, ephemeral cryptographically random keys are generated at startup.

## API Reference

- Interactive view inside the app: **`/api-docs`**
- Raw OpenAPI 3.0 JSON: **`/api/docs/openapi.json`**

## Scripts

- `npm run dev` — Start Express backend + Vite frontend together on `http://localhost:3000`
- `npm run build` — Build production frontend bundle into `dist/`
- `npm start` — Run production Express server serving both API and `dist/` on port 3000
- `npm run lint` — Type-check TypeScript (`tsc --noEmit`)
- `npm run seed` — Force-reset and re-seed sample data

## Run with Docker Compose

```bash
docker-compose up --build
```

Then open `http://localhost:3000`. Store data is persisted in the `kestrel_data` Docker volume, and the database seeds automatically on first startup. You can optionally define variables from `.env.example` before starting.

