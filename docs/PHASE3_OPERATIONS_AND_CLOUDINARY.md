# Maison Cake — Phase 3 Operations, Cloudinary Media & E-Commerce Documentation

## 1. Architecture & Strict Ownership Boundary

Maison Cake separates **Infrastructure Ownership** from **Shop Administration** and **Public Storefront** access:

- **Infrastructure Owner (Cloudflare, D1, Cloudinary, GitHub, Secrets)**: Retains exclusive control over `wrangler` deployments, D1 migrations, `SESSION_SIGNING_SECRET`, `ADMIN_SETUP_SECRET`, and Cloudinary account credentials (`CLOUDINARY_API_SECRET`).
- **Shop Administrator (`/admin/login` → `/admin/dashboard`)**: Manages only authorized business entities (products, categories, variants, orders, manual payments, customers, custom cake inquiries, coupons, reviews, banners, shop settings, and signed image uploads). Never receives access to infrastructure controls, environment variables, secrets, arbitrary SQL, or extra admin accounts.
- **Public Customer Storefront**: Reads only active/published catalog entities and approved reviews, submits server-validated orders and custom inquiries, and tracks orders only with matching Order Number (`MC-YYYY-XXXX`) and normalized Bangladesh mobile number.

---

## 2. Database Migration (`0003_phase3_operations.sql`)

Applied on top of `0001_initial_schema.sql` and `0002_admin_auth_foundation.sql`:

- **`shop_settings`**: Extended with `logo_url`, `brand_description`, `opening_time`, `closing_time`, `closed_days`, `payment_instructions`, and structured `delivery_settings_json` (`inside_delivery_charge_bdt`, `outside_delivery_charge_bdt`, `minimum_order_bdt`, `delivery_areas`) & `payment_settings_json` (`bkash_number`, `nagad_number`).
- **`orders`**: Enforces `order_status` (`Pending`, `Confirmed`, `Preparing`, `Ready for Delivery`, `Out for Delivery`, `Delivered`, `Cancelled`), `payment_status`, `coupon_code`, `internal_notes`, and unique `idempotency_key` to prevent duplicate checkout submissions.
- **`order_items`**: Immutable snapshots of `product_name_snapshot`, `size_snapshot`, `flavour_snapshot`, `egg_type_snapshot`, `unit_price`, `quantity`, `line_total` in minor currency units (`BDT * 100`).
- **`order_status_history`**: Chronological log of order status transitions with optional notes and admin attribution.
- **`payment_transactions`**: Manual bKash / Nagad / Cash on Delivery verification ledger (`transaction_reference`, `sender_number`, `amount`, `verified_by_admin_id`, `verified_at`, `notes`).
- **`image_assets`**: Registry of confirmed Cloudinary assets (`public_id`, `secure_url`, `folder`, `width`, `height`, `format`, `bytes`).
- **`custom_requests` & `custom_request_notes`**: Bespoke cake inquiries supporting 6 operational statuses (`New`, `Reviewing`, `Quoted`, `Accepted`, `Rejected`, `Completed`) and internal admin notes.
- **`admin_audit_logs`**: Security and operational audit trail with automatic redaction of sensitive keys.

Run migrations locally or in production from `worker/`:

```bash
wrangler d1 migrations apply maison-cake-db-dev --local
wrangler d1 migrations apply maison-cake-db-prod --remote --env production
```

---

## 3. Cloudinary Setup & Signed Upload Flow

### Required Worker Secrets (Never Prefix with `VITE_`)

Configure in `worker/` via Wrangler:

```bash
wrangler secret put SESSION_SIGNING_SECRET
wrangler secret put ADMIN_SETUP_SECRET
wrangler secret put CLOUDINARY_CLOUD_NAME
wrangler secret put CLOUDINARY_API_KEY
wrangler secret put CLOUDINARY_API_SECRET
```

### Signed Admin Upload Flow

1. Admin UI selects an image (`JPG`, `PNG`, `WebP`, or `AVIF`, max 5 MB) in `ImageManager`.
2. Frontend calls `POST /api/admin/images/sign` with `{ category }`.
3. Worker validates session + CSRF + `admin:manage_images` permission and returns `{ cloudName, apiKey, timestamp, signature, folder, allowedFormats, uploadUrl }` signed via SHA-1 (`apiSecret` never leaves the Worker).
4. Browser uploads directly to `https://api.cloudinary.com/v1_1/<cloudName>/image/upload`.
5. Frontend calls `POST /api/admin/images/confirm` to validate the host/folder prefix and register the asset in D1 `image_assets`.
6. Safe Deletion (`POST /api/admin/images/delete`) verifies zero references across `products`, `categories`, `banners`, and `shop_settings` (`409 IMAGE_IN_USE` if still referenced) before invoking Cloudinary `destroy` and removing D1 metadata.

### Public Custom Cake Reference Upload

- `POST /api/public/custom-requests/upload` is rate-limited (`25` requests / 5 minutes per IP), accepts `multipart/form-data` up to 3 MB, verifies JPEG/PNG/WebP/AVIF magic bytes server-side, uploads to `<folderRoot>/custom-requests`, and returns `{ secureUrl, publicId }`.

### Frontend Delivery Optimization

- `optimizeCloudinaryUrl(url, width)` and `<SafeImage />` automatically inject `f_auto,q_auto,w_<width>` on `res.cloudinary.com/.../image/upload/` URLs.

---

## 4. API Endpoints Summary

### Public Storefront (`/api/public/*`)
- `GET /api/public/shop` — Public shop identity, delivery rules, payment instructions, hours, social links.
- `GET /api/public/categories` — Active categories with product counts.
- `GET /api/public/products` & `GET /api/public/products/:slug` — Active catalog & variants.
- `GET /api/public/banners` — Active sorted homepage banners.
- `GET /api/public/reviews` — Approved customer reviews only.
- `POST /api/public/coupons/validate` — Server-side promo validation & discount calculation.
- `POST /api/public/orders` — Server-authoritative order creation (D1 prices, delivery fee, coupon, idempotency).
- `GET /api/public/orders/track?orderNumber=&phone=` — Verified order tracking & timeline.
- `POST /api/public/custom-requests/upload` & `POST /api/public/custom-requests` — Bespoke cake requests.

### Protected Shop Admin (`/api/admin/*`)
*(Requires HttpOnly session cookie + CSRF token + server-verified `SHOP_ADMIN` permission)*
- `GET /api/admin/dashboard?range=7d|30d|all` — KPIs (`totalRevenueBdt` sums strictly `Delivered` + `Paid`), recent orders, bestsellers.
- `GET|POST /api/admin/products` & `GET|PUT|DELETE /api/admin/products/:id` — Products & `product_variants` batch CRUD.
- `GET|POST /api/admin/categories` & `PUT|DELETE /api/admin/categories/:id` — Categories CRUD (delete blocked if products exist).
- `GET /api/admin/orders`, `GET /api/admin/orders/:id`, `PATCH /api/admin/orders/:id/status`, `PATCH /api/admin/orders/:id/payment`.
- `GET /api/admin/customers` — Aggregated customer order & spend metrics.
- `GET /api/admin/custom-requests`, `PATCH /api/admin/custom-requests/:id`.
- `GET|POST /api/admin/coupons`, `PUT|DELETE /api/admin/coupons/:id`.
- `GET /api/admin/reviews`, `PATCH|DELETE /api/admin/reviews/:id`.
- `GET|POST /api/admin/banners`, `PUT|DELETE /api/admin/banners/:id`.
- `GET /api/admin/images`, `POST /api/admin/images/sign`, `POST /api/admin/images/confirm`, `POST /api/admin/images/delete`.
- `GET|PUT /api/admin/shop-settings`.

---

## 5. QA Verification Checklist

- [ ] Worker TypeScript compiles (`npx tsc -p worker/tsconfig.json --noEmit`).
- [ ] Unit & integration tests pass (`npx tsx --test worker/tests/auth.test.ts worker/tests/phase3.test.ts`).
- [ ] Frontend compiles and passes lint (`npm run build` & `npm run lint`).
- [ ] Unauthenticated `/api/admin/*` returns `401`; missing CSRF returns `403`.
- [ ] `CLOUDINARY_API_SECRET` never appears in any API response or `dist/` bundle.
- [ ] Revenue KPIs exclude `Pending` and `Cancelled` orders and count only `Delivered` + `Paid`.
