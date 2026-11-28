-- Phase 2 Database Indexes & Single-Admin Integrity Enforcement

-- Enforce at most ONE active Shop Admin account at the database level
CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_single_active
  ON admins (is_active)
  WHERE is_active = 1;

CREATE INDEX IF NOT EXISTS idx_admins_email
  ON admins (email);

-- Sessions lookups and expiry sweeps
CREATE INDEX IF NOT EXISTS idx_sessions_admin_id
  ON sessions (admin_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
  ON sessions (expires_at);

-- Categories
CREATE INDEX IF NOT EXISTS idx_categories_active_sort
  ON categories (is_active, sort_order);

-- Products
CREATE INDEX IF NOT EXISTS idx_products_category_active
  ON products (category_id, is_available);

CREATE INDEX IF NOT EXISTS idx_products_featured_bestseller
  ON products (is_available, is_featured, is_bestseller);

-- Product Variants
CREATE INDEX IF NOT EXISTS idx_variants_product_id
  ON product_variants (product_id, is_available);

-- Orders & Customers
CREATE INDEX IF NOT EXISTS idx_orders_customer_id
  ON orders (customer_id);

CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON orders (order_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_delivery_date
  ON orders (delivery_date);

-- Custom Requests
CREATE INDEX IF NOT EXISTS idx_custom_requests_status_created
  ON custom_requests (status, created_at DESC);

-- Coupons
CREATE INDEX IF NOT EXISTS idx_coupons_active_code
  ON coupons (is_active, code);

-- Reviews
CREATE INDEX IF NOT EXISTS idx_reviews_product_approved
  ON reviews (product_id, is_approved);

-- Banners
CREATE INDEX IF NOT EXISTS idx_banners_active_sort
  ON banners (is_active, sort_order);

-- Rate limits window cleanup
CREATE INDEX IF NOT EXISTS idx_rate_limits_window
  ON rate_limits (window_start);
