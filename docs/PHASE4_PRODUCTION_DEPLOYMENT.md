# Maison Cake — Phase 4 Production Deployment & Operations Guide

> **Deployment Status:** Application code, database migrations, SEO configuration, and automated Worker security/e-commerce tests are verified in the repository. The application has **not** yet been deployed to live Cloudflare Pages or Cloudflare Workers; the Infrastructure Owner must perform the live provisioning and secret setup steps below.

---

## 1. Summary of Phase 4 Changes

1. **Backend Hardening & Persistence (`/worker`)**
   - Added additive D1 migration `worker/migrations/0004_phase4_hardening.sql` introducing `newsletter_subscribers` and `contact_messages` tables plus production performance indexes on `orders(created_at)`, `products(created_at)`, `image_assets(secure_url)`, `newsletter_subscribers(email)`, and `contact_messages(created_at)`.
   - Made product + variant creation and updates atomic via `D1Database.batch(...)` in `worker/src/repositories/product.repository.ts`.
   - Escaped SQL `LIKE` wildcards (`%`, `_`, `\`) across product search, admin order search, customer search, and Cloudinary asset deletion reference checks.
   - Enforced trusted image origin validation (`validateTrustedImageUrl`) blocking unapproved external hosts, `http://`, `javascript:`, and `data:` URIs on product galleries, banners, and public custom cake requests.
   - Tightened production origin/CSRF checks (`validateRequestOrigin` requires `Origin`/`Referer` match or `X-Requested-With: XMLHttpRequest` for unauthenticated public mutations; admin routes continue requiring `HttpOnly` signed session cookie + `X-CSRF-Token`).
   - Added selective response caching (`Cache-Control: public, max-age=60, stale-while-revalidate=300` exclusively on public read-only catalog/shop/banner/review GET endpoints; `no-store, private` enforced on `/api/public/orders/track`, `/api/auth/*`, `/api/admin/*`, and all mutations).
   - Added sanitized 500 error logging in `worker/src/utils/response.ts` (logs path, error name, and truncated message—never request bodies, cookies, tokens, or secrets).

2. **Frontend Integration, SEO, Accessibility & Performance (`/src`, `/public`)**
   - Added dynamic head SEO management (`src/components/common/SeoHead.tsx`) updating document titles, meta descriptions, canonical URLs, OpenGraph tags, Twitter/X cards, `noindex, nofollow` on `/admin/*`, `/cart`, `/checkout`, and `/track-order`, plus Schema.org `Bakery`, `Product` (BDT currency, no fabricated ratings), and `FAQPage` JSON-LD.
   - Added `/public/robots.txt` and `/public/sitemap.xml`.
   - Implemented route-based code splitting (`React.lazy` + `Suspense`) in `src/App.tsx` so customer traffic avoids downloading admin bundles.
   - Wired homepage newsletter signup (`POST /api/public/newsletter`) and contact form (`POST /api/public/contact`) to Cloudflare D1.
   - Added catalog and admin table pagination, keyboard `Escape` handlers on drawers/modals, skip-to-content links, global `:focus-visible` outlines, and `decoding="async"` on images.
   - Removed unused server/AI npm dependencies (`@google/genai`, `dotenv`, `express`, `@types/express`) and deleted dead `src/data/adminMockData.ts`.

---

## 2. Issues Found & Fixed During Phase 4 Audit

- **Headerless Public POST Bypass Risk:** Mutating endpoints without `Origin` or `Referer` could previously slip through browser-origin validation; in production mode, `validateRequestOrigin` now requires either an allowlisted `Origin`/`Referer` or `X-Requested-With: XMLHttpRequest`.
- **Same-Site vs Cross-Origin Session Cookies:** `session.service.ts` now selects `SameSite=None; Secure` automatically when `ALLOWED_ORIGIN` uses `https://` in production, while keeping `SameSite=Lax` for local development.
- **Unvalidated External Image URLs & Cloudinary Prefix:** Strengthened image URL validation to permit only bundled assets or `https://res.cloudinary.com/<CLOUDINARY_CLOUD_NAME>/...` and verified both `public_id` and `folder` start with `${folderRoot}/` on upload confirmation.
- **Non-Atomic Product Saves & Date Edge Cases:** Wrapped product + variant writes in `D1Database.batch(...)` and guarded `coupon.starts_at` / `expires_at` parsing against invalid dates.
- **Preview-Only Copy & Unwired Forms:** Replaced Phase 1 placeholder notices across `brand.ts`, `faqs.ts`, `PrivacyPolicyPage.tsx`, `AboutPage.tsx`, and error strings; wired newsletter & contact forms to D1; gated sample tracking helpers behind `import.meta.env.DEV`.

---

## 3. Current Functional Boundaries & Manual Workflows

- **bKash / Nagad Payments:** Checkout records the customer's selected mobile payment method, sender mobile number, and Transaction ID (`TrxID`), setting initial payment status to `Pending Verification` (or `Unpaid` for Cash on Delivery). Automated bKash/Nagad gateway API webhooks are **not** integrated; the Shop Admin verifies TrxIDs manually inside `/admin/orders`.
- **Cloudinary Cleanup on Replace:** Deleted/unused image cleanup in the Admin Media Library explicitly checks D1 references before destroying assets; bulk orphan sweeps are intentionally manual.
- **Single-Vendor Admin Account:** Exactly one `SHOP_ADMIN` account is supported and provisioned via `/api/setup/admin` using the Infrastructure Owner's `ADMIN_SETUP_SECRET`.

---

## 4. Infrastructure Architecture & Bindings

| Component | Service | Responsibility |
| --- | --- | --- |
| Storefront & Admin UI | Cloudflare Pages (`npm run build` -> `dist/`) | Static React SPA serving `/` and `/admin/*` |
| Backend API | Cloudflare Workers (`worker/src/index.ts`) | Auth, public catalog/orders/tracking/newsletter/contact, protected shop admin APIs, Cloudinary signing |
| Relational Store | Cloudflare D1 (`DB` binding) | Products, variants, categories, orders, customers, coupons, reviews, banners, shop settings, admin sessions, audit logs, newsletter/contact records |
| Media CDN | Cloudinary | Signed direct uploads & `f_auto,q_auto` delivery |

**Recommended Routing (Best Security & Simplicity):**
Mount the Worker on a custom route on the same domain as Pages, e.g. `https://maisoncake.com/api/*`, with `VITE_API_BASE_URL` unset (or empty) in Pages so frontend requests target same-origin `/api/...`.

If hosting the Worker on a separate origin (e.g. `https://api.maisoncake.com`):
- Set Cloudflare Pages build-time env var `VITE_API_BASE_URL=https://api.maisoncake.com`.
- Set Worker variable `ALLOWED_ORIGIN=https://maisoncake.com` in `worker/wrangler.toml`.

---

## 5. Required Worker Environment Variables & Secrets

Public/non-secret variables (`worker/wrangler.toml` `[vars]`):
- `ENVIRONMENT="production"`
- `ALLOWED_ORIGIN="https://your-production-domain.com"`
- `CLOUDINARY_CLOUD_NAME="your-cloud-name"`
- `CLOUDINARY_UPLOAD_FOLDER_ROOT="maison-cake"`

**Confidential Secrets (MUST be set via `wrangler secret put` — NEVER stored in `wrangler.toml` or frontend env vars):**

```bash
cd worker
npx wrangler secret put SESSION_SIGNING_SECRET
npx wrangler secret put ADMIN_SETUP_SECRET
npx wrangler secret put CLOUDINARY_API_KEY
npx wrangler secret put CLOUDINARY_API_SECRET
```

- `SESSION_SIGNING_SECRET`: 32+ random bytes (e.g. `openssl rand -hex 32`)
- `ADMIN_SETUP_SECRET`: one-time setup token (may be rotated/deleted after creating the admin user)
- `CLOUDINARY_API_KEY` & `CLOUDINARY_API_SECRET`: from the Infrastructure Owner's Cloudinary dashboard

---

## 6. D1 Migrations, Backups & Rollback Procedure

### Apply Migrations in Order (`0001` through `0004`)

```bash
# Export a safety backup before applying production migrations
npx wrangler d1 export maison-cake-db --remote --output="./backup-pre-phase4-$(date +%F).sql"

# Apply pending migrations safely (additive schema changes only)
npx wrangler d1 migrations apply maison-cake-db --remote
```

Migration sequence verified in `worker/migrations/`:
1. `0001_initial_schema.sql` — core auth, catalog, order, audit tables
2. `0002_phase3_operations.sql` — Phase 3 operations columns, image_assets, order notes, banners
3. `0003_seed_data.sql` — idempotent starter catalog/categories/settings (`INSERT OR IGNORE`)
4. `0004_phase4_hardening.sql` — `newsletter_subscribers`, `contact_messages`, and performance indexes

### Rollback Guidance
- `0004_phase4_hardening.sql` is purely additive (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`).
- To roll back application code without losing orders: redeploy the prior Worker version via `npx wrangler rollback` and redeploy the previous Pages deployment from the Cloudflare Pages Deployments tab.
- Only restore from the `.sql` export backup if full schema/data rollback is required.

---

## 7. Frontend Build & Cloudflare Pages Deployment

```bash
# From repository root
npm ci
npm run lint
npm run build
```

Deploy `dist/` to Cloudflare Pages via Git integration or Wrangler:
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **SPA Routing:** Ensure `public/_redirects` or Cloudflare Pages SPA fallback handles client-side routes (e.g. `/* /index.html 200`, noting Pages automatically treats missing files as SPA fallback unless `404.html` exists).

Update `public/robots.txt` and `public/sitemap.xml` with your live canonical domain before production launch.

---

## 8. Worker Deployment & Initial Admin Provisioning

```bash
# Run automated backend checks before deploying
npx tsc -p worker/tsconfig.json --noEmit
npx tsx --test worker/tests/auth.test.ts worker/tests/phase3.test.ts worker/tests/phase4.test.ts

# Deploy Worker from /worker
cd worker
npx wrangler deploy
```

Provision the single Shop Admin account **once** over HTTPS:

```bash
curl -X POST "https://your-domain.com/api/setup/admin" \
  -H "Content-Type: application/json" \
  -H "X-Admin-Setup-Secret: YOUR_ADMIN_SETUP_SECRET" \
  -d '{
    "name": "Shop Administrator",
    "email": "admin@your-domain.com",
    "password": "STRONG_UNIQUE_PASSWORD"
  }'
```

Confirm subsequent setup calls return HTTP `403`.

---

## 9. Production Smoke-Testing Checklist

1. **Storefront & SEO**
   - Visit `/`, `/cakes`, `/categories`, `/cake/strawberry-chantilly-crown`, `/custom-cake`, `/about`, `/contact`, `/faq`, `/privacy-policy`.
   - Confirm dynamic `<title>`, canonical `<link>`, OpenGraph metadata, and `Product` / `Bakery` / `FAQPage` JSON-LD render properly.
   - Verify `/robots.txt` and `/sitemap.xml` return 200 OK, and `/admin/*`, `/cart`, `/checkout`, and `/track-order` emit `<meta name="robots" content="noindex, nofollow" />`.
2. **Customer Flows**
   - Place a Cash on Delivery order and a bKash manual-TrxID order -> verify server computes totals, creates customer & order rows, returns `MC-YYYY-NNNN`.
   - Look up the order at `/track-order` with Order Number + phone -> confirm status timeline matches D1 and response has `Cache-Control: no-store, private`.
   - Submit a custom cake inquiry (with Cloudinary image upload) and newsletter + contact messages -> confirm persistence in D1.
3. **Shop Admin Operations (`/admin/login`)**
   - Sign in as `SHOP_ADMIN` -> confirm `HttpOnly` cookie and CSRF token protection work; verify unauthenticated `/api/admin/*` returns `401`.
   - Create/edit a cake with uploaded Cloudinary photography, update order status (`Pending -> Confirmed`), verify manual payment (`Pending Verification -> Paid`), and inspect dashboard revenue metrics.
   - Verify no Cloudflare, D1, GitHub, source code, or secret management UI appears anywhere in the Admin Panel.

---

## 10. Manual Infrastructure Owner Action Items

Before announcing launch:
1. Create Cloudflare D1 database (`maison-cake-db`), copy `database_id` into `worker/wrangler.toml`.
2. Configure Cloudinary account (`CLOUDINARY_CLOUD_NAME`, upload folder `maison-cake`) and set `wrangler secret put` secrets (`SESSION_SIGNING_SECRET`, `ADMIN_SETUP_SECRET`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
3. Bind custom domain and configure Pages (`dist/`) + Worker route (`/api/*`).
4. Run `wrangler d1 migrations apply maison-cake-db --remote`, deploy Worker & Pages, run `/api/setup/admin` once, and replace default shop phone/address/bKash/Nagad numbers inside `/admin/settings`.
