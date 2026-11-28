# Maison Cake — Phase 2 Deployment, Security & Testing Guide

## 1. Architecture & Role Separation

- **Frontend (Cloudflare Pages):** React + TypeScript + Tailwind CSS + React Router. Communicates with the Worker API via `src/lib/api/*` using `credentials: 'include'`.
- **Backend (Cloudflare Workers):** `worker/` handles authentication, sessions, CSRF verification, rate limiting, and parameterized D1 queries.
- **Database (Cloudflare D1):** Binding `DB` (`maison-cake-db-dev` / `maison-cake-db-prod`). Monetary amounts are stored as exact integer minor units (`poisha`, `1 BDT = 100`).
- **Role Boundaries:**
  - **Infrastructure Owner:** Controls Cloudflare, D1, Secrets, GitHub, and one-time Admin Setup outside the Shop Admin UI.
  - **Shop Administrator:** Single active account (`admins` table) restricted strictly to `/api/auth/*` and `/api/admin/*` shop management APIs.
  - **Public Customer:** Accesses `/api/public/*` read-only active storefront endpoints.

---

## 2. Cloudflare Resource Setup (Infrastructure Owner Only)

### Step A: Create D1 Databases
```bash
cd worker
npx wrangler d1 create maison-cake-db-dev
npx wrangler d1 create maison-cake-db-prod
```
Copy the returned `database_id` values into `worker/wrangler.toml` (`REPLACE_WITH_DEV_D1_DATABASE_ID` and `REPLACE_WITH_PROD_D1_DATABASE_ID`).

### Step B: Configure Allowed Origin
Update `ALLOWED_ORIGIN` in `worker/wrangler.toml` under `[env.production.vars]` to your exact Cloudflare Pages URL (for example, `https://maison-cake.pages.dev`). Never use `*` with `credentials: 'include'`.

### Step C: Apply D1 Migrations
Local development database:
```bash
cd worker
npx wrangler d1 migrations apply maison-cake-db-dev --local
```
Production remote database:
```bash
cd worker
npx wrangler d1 migrations apply maison-cake-db-prod --remote --env production
```

### Step D: Configure Worker Secrets (Never Commit to Source Control)
Generate two strong 32+ byte random secrets and store them as Cloudflare Worker Secrets:
```bash
cd worker
npx wrangler secret put SESSION_SIGNING_SECRET --env production
npx wrangler secret put ADMIN_SETUP_SECRET --env production
```
For local `wrangler dev`, place them in `worker/.dev.vars` (which is gitignored):
```ini
SESSION_SIGNING_SECRET="your-local-dev-64-char-random-secret"
ADMIN_SETUP_SECRET="your-local-dev-setup-secret"
```

---

## 3. Deploy the Worker & Provision the First Admin

### Deploy Worker
```bash
cd worker
npx wrangler deploy --env production
```

### One-Time Initial Admin Provisioning
There is **no public setup page** and **no default password**. The infrastructure owner provisions the single Shop Admin account once via `POST /api/setup/admin`:

```bash
curl -X POST "https://YOUR_WORKER_DOMAIN/api/setup/admin" \
  -H "Content-Type: application/json" \
  -H "X-Setup-Secret: YOUR_ADMIN_SETUP_SECRET" \
  -d '{
    "email": "shop-admin@yourdomain.com",
    "password": "ReplaceWithStrong12+CharPassword!"
  }'
```
- Password policy requires **12+ characters**, including uppercase, lowercase, a digit, and a special character.
- Once created, any subsequent call to `POST /api/setup/admin` returns `410 Gone` (`SETUP_ALREADY_COMPLETED`).
- After provisioning, you may rotate or remove `ADMIN_SETUP_SECRET` if desired.

---

## 4. Distributed Rate Limiting Strategy

Because Cloudflare Workers execute across distributed edge isolates, in-memory `Map` rate limiting is bypassed across PoPs. This implementation uses:
1. **Primary Edge Binding (Optional):** Uncomment `[[ratelimits]]` in `worker/wrangler.toml` (`AUTH_RATE_LIMITER`) when deploying on a Cloudflare Workers plan with native Rate Limiting enabled.
2. **Shared D1 Rate-Limit Store:** Atomic `rate_limits` table tracking client IP (`CF-Connecting-IP`) and email attempts across all Worker isolates (`5` attempts per `15 minutes` on `/api/auth/login`).

---

## 5. Phase 2 Testing Checklist

Run automated auth/authz unit tests:
```bash
cd worker
npm test
```

Verify end-to-end checklist:
1. `npx wrangler dev --port 8787` starts cleanly.
2. D1 database binds as `DB`.
3. `0001_initial_schema.sql` and `0002_indexes.sql` apply cleanly.
4. `POST /api/setup/admin` succeeds once with valid `X-Setup-Secret`.
5. Repeated `POST /api/setup/admin` returns `410 Gone`.
6. `POST /api/auth/login` succeeds with valid credentials and sets `HttpOnly; SameSite=Lax` cookie (`Secure` in production).
7. Invalid password returns generic `401` (`Invalid email or password`).
8. Unauthenticated `GET /api/admin/dashboard` returns `401`.
9. Tampered or missing session cookie returns `401`.
10. Expired session row is deleted and returns `401`.
11. `POST /api/auth/logout` revokes the D1 session row and clears cookie.
12. `POST /api/auth/change-password` invalidates all prior sessions and issues a new session cookie.
13. Mutating `/api/admin/*` requests without `X-CSRF-Token` or from disallowed `Origin` return `403`.
14. Repeated failed logins trigger `429 Too Many Requests` with `Retry-After`.
15. `/api/public/*` exposes only active categories, products, banners, and public shop settings.
16. Shop Admin routes never expose Cloudflare, D1, secrets, or infrastructure controls.
17. `/admin/login` and `/admin/dashboard` verify real session state via `GET /api/auth/me`.
18. All Phase 1 storefront routes (`/`, `/cakes`, `/cake/:slug`, `/cart`, `/checkout`, `/custom-cake`, etc.) remain functional.
