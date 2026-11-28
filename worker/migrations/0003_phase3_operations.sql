-- Phase 3 Operational Schema Migration
-- Preserves all existing tables and data while adding Phase 3 tables,
-- shop settings fields, and exact Phase 3 status constraints.

PRAGMA foreign_keys = OFF;

-- 1. Extend shop_settings with Phase 3 shop-level fields (preserving row id = 1)
ALTER TABLE shop_settings ADD COLUMN brand_description TEXT NOT NULL DEFAULT 'Handcrafted patisserie cakes baked to order with warmth, thoughtful ingredients, and refined presentation in Bangladesh.';
ALTER TABLE shop_settings ADD COLUMN opening_time TEXT NOT NULL DEFAULT '10:00';
ALTER TABLE shop_settings ADD COLUMN closing_time TEXT NOT NULL DEFAULT '21:00';
ALTER TABLE shop_settings ADD COLUMN closed_days TEXT NOT NULL DEFAULT 'None';
ALTER TABLE shop_settings ADD COLUMN payment_instructions TEXT NOT NULL DEFAULT 'For manual bKash or Nagad payments, include your transaction reference at checkout so our team can verify it.';

-- 2. Rebuild orders table cleanly to support Phase 3 payment statuses & operational columns while preserving rows
CREATE TABLE IF NOT EXISTS orders_new (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  customer_id TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  district TEXT NOT NULL,
  area TEXT NOT NULL,
  delivery_date TEXT NOT NULL,
  delivery_time TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash on Delivery', 'bKash', 'Nagad', 'Manual bKash', 'Manual Nagad')),
  payment_status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Unpaid', 'Pending Verification', 'Pending', 'Paid', 'Failed', 'Refunded')),
  payment_reference TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_charge INTEGER NOT NULL DEFAULT 0 CHECK (delivery_charge >= 0),
  discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  coupon_code TEXT NOT NULL DEFAULT '',
  order_notes TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  order_status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    order_status IN ('Pending', 'Confirmed', 'Preparing', 'Ready for Delivery', 'Out for Delivery', 'Delivered', 'Cancelled')
  ),
  idempotency_key TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT
);

INSERT INTO orders_new (
  id, order_number, customer_id, delivery_address, district, area,
  delivery_date, delivery_time, payment_method, payment_status,
  subtotal, delivery_charge, discount, total, order_notes, order_status,
  created_at, updated_at
)
SELECT
  id, order_number, customer_id, delivery_address, district, area,
  delivery_date, delivery_time, payment_method,
  CASE WHEN payment_status = 'Pending' THEN 'Unpaid' ELSE payment_status END,
  subtotal, delivery_charge, discount, total, order_notes, order_status,
  created_at, updated_at
FROM orders;

DROP TABLE orders;
ALTER TABLE orders_new RENAME TO orders;

-- 3. Rebuild custom_requests table cleanly to support Phase 3 statuses while preserving rows
CREATE TABLE IF NOT EXISTS custom_requests_new (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  cake_type TEXT NOT NULL,
  cake_size TEXT NOT NULL,
  flavour TEXT NOT NULL,
  egg_type TEXT NOT NULL CHECK (egg_type IN ('With Egg', 'Eggless')),
  delivery_date TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  reference_image_url TEXT NOT NULL DEFAULT '',
  special_instructions TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewing', 'Quoted', 'Accepted', 'Rejected', 'Completed', 'New Inquiry', 'Confirmed', 'Cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO custom_requests_new (
  id, customer_name, phone, cake_type, cake_size, flavour, egg_type,
  delivery_date, delivery_address, reference_image_url, special_instructions,
  status, created_at, updated_at
)
SELECT
  id, customer_name, phone, cake_type, cake_size, flavour, egg_type,
  delivery_date, delivery_address, reference_image_url, special_instructions,
  CASE WHEN status = 'New Inquiry' THEN 'New' WHEN status = 'Confirmed' THEN 'Accepted' ELSE status END,
  created_at, updated_at
FROM custom_requests;

DROP TABLE custom_requests;
ALTER TABLE custom_requests_new RENAME TO custom_requests;

PRAGMA foreign_keys = ON;

-- 4. Immutable Order Item Snapshots
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT,
  variant_id TEXT,
  product_name_snapshot TEXT NOT NULL,
  size_snapshot TEXT NOT NULL,
  flavour_snapshot TEXT NOT NULL,
  egg_type_snapshot TEXT NOT NULL,
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total INTEGER NOT NULL CHECK (line_total >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- 5. Order Status Transition Audit History
CREATE TABLE IF NOT EXISTS order_status_history (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  changed_by_admin_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 6. Payment Transactions & Manual Verification Ledger
CREATE TABLE IF NOT EXISTS payment_transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL CHECK (payment_status IN ('Unpaid', 'Pending Verification', 'Paid', 'Failed', 'Refunded')),
  transaction_reference TEXT NOT NULL DEFAULT '',
  sender_number TEXT NOT NULL DEFAULT '',
  amount INTEGER NOT NULL CHECK (amount >= 0),
  verified_by_admin_id TEXT,
  verified_at TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 7. Cloudinary Image Asset Registry
CREATE TABLE IF NOT EXISTS image_assets (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  secure_url TEXT NOT NULL,
  folder TEXT NOT NULL,
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  format TEXT NOT NULL DEFAULT '',
  resource_type TEXT NOT NULL DEFAULT 'image',
  bytes INTEGER NOT NULL DEFAULT 0,
  created_by_admin_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (created_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 8. Admin Audit Logs (No secrets, tokens, or passwords logged)
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT,
  action_type TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- 9. Custom Request Internal Notes
CREATE TABLE IF NOT EXISTS custom_request_notes (
  id TEXT PRIMARY KEY,
  custom_request_id TEXT NOT NULL,
  admin_id TEXT,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (custom_request_id) REFERENCES custom_requests(id) ON DELETE CASCADE,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- Recreate indexes on rebuilt tables + new Phase 3 indexes
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date ON orders (delivery_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency ON orders (idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_custom_requests_status_created ON custom_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON order_status_history (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_tx_order ON payment_transactions (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_image_assets_folder ON image_assets (folder, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_custom_request_notes_req ON custom_request_notes (custom_request_id, created_at DESC);
