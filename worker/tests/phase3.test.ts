import assert from 'node:assert/strict';
import test from 'node:test';
import { handleApiRequest } from '../src/router.ts';
import { D1Database, D1PreparedStatement, D1Result, Env } from '../src/types/env.ts';

/**
 * In-memory relational mock of Cloudflare D1 supporting Phase 3 operations:
 * - Auth (admins, sessions, rate_limits, admin_audit_logs)
 * - Catalog (categories, products, product_variants)
 * - Media (image_assets)
 * - Commerce (shop_settings, customers, orders, order_items, order_status_history, payment_transactions, coupons)
 * - Engagement (custom_requests, custom_request_notes, reviews, banners)
 */
function createPhase3MockD1(): D1Database {
  const admins: Array<Record<string, unknown>> = [];
  const sessions: Array<Record<string, unknown>> = [];
  const rateLimits = new Map<string, { attempt_count: number; window_start: number; blocked_until: number }>();
  const auditLogs: Array<Record<string, unknown>> = [];
  const categories: Array<Record<string, unknown>> = [];
  const products: Array<Record<string, unknown>> = [];
  const variants: Array<Record<string, unknown>> = [];
  const imageAssets: Array<Record<string, unknown>> = [];
  const customers: Array<Record<string, unknown>> = [];
  const orders: Array<Record<string, unknown>> = [];
  const orderItems: Array<Record<string, unknown>> = [];
  const orderHistory: Array<Record<string, unknown>> = [];
  const paymentTransactions: Array<Record<string, unknown>> = [];
  const coupons: Array<Record<string, unknown>> = [];
  const customRequests: Array<Record<string, unknown>> = [];
  const customNotes: Array<Record<string, unknown>> = [];
  const reviews: Array<Record<string, unknown>> = [];
  const banners: Array<Record<string, unknown>> = [];

  const shopSettings: Record<string, unknown> = {
    id: 1,
    shop_name: 'Maison Cake',
    tagline: 'Every Cake Tells a Sweet Story.',
    logo_url: '',
    brand_description: 'Luxury patisserie in Dhaka',
    phone: '+8801700000000',
    whatsapp_number: '+8801700000000',
    email: 'hello@maisoncake.example.com',
    address: 'Banani, Dhaka',
    district: 'Dhaka',
    business_hours: '10:00 AM - 9:00 PM',
    opening_time: '10:00',
    closing_time: '21:00',
    closed_days: 'None',
    payment_instructions: 'Pay via bKash or COD',
    currency: 'BDT',
    default_language: 'en',
    delivery_settings_json: JSON.stringify({
      standard_fee_minor: 12000,
      inside_fee_minor: 12000,
      outside_fee_minor: 25000,
      free_above_minor: 500000,
      minimum_order_minor: 50000,
      delivery_areas: ['Banani', 'Gulshan'],
      accepting_orders: true,
    }),
    payment_settings_json: JSON.stringify({
      cash_on_delivery: true,
      bkash: true,
      nagad: true,
      bkash_number: '01711000000',
      nagad_number: '01811000000',
    }),
    social_links_json: JSON.stringify({ instagram: '', facebook: '', tiktok: '' }),
    updated_at: new Date().toISOString(),
  };

  function runQuery(sql: string, params: unknown[]): { first: unknown; results: unknown[] } {
    const norm = sql.replace(/\s+/g, ' ').trim();
    const now = new Date().toISOString();

    // --- Auth & Rate limits ---
    if (norm.startsWith('SELECT COUNT(*) as total FROM admins')) {
      return { first: { total: admins.length }, results: [{ total: admins.length }] };
    }
    if (norm.includes('FROM admins WHERE email = ?')) {
      const found = admins.find((a) => a.email === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.includes('FROM admins WHERE id = ?')) {
      const found = admins.find((a) => a.id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.startsWith('INSERT INTO admins')) {
      admins.push({
        id: params[0],
        email: params[1],
        password_hash: params[2],
        password_salt: params[3],
        is_active: 1,
        created_at: now,
        updated_at: now,
        last_login_at: null,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('UPDATE admins SET last_login_at')) {
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO sessions')) {
      sessions.push({
        id: params[0],
        admin_id: params[1],
        token_hash: params[2],
        csrf_token_hash: params[3],
        expires_at: params[4],
        created_at: now,
        last_activity_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.includes('FROM sessions WHERE token_hash = ?')) {
      const found = sessions.find((s) => s.token_hash === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.startsWith('UPDATE sessions SET last_activity_at')) {
      return { first: null, results: [] };
    }
    if (norm.includes('FROM rate_limits WHERE rate_key = ?')) {
      const entry = rateLimits.get(String(params[0])) ?? null;
      return { first: entry, results: entry ? [entry] : [] };
    }
    if (norm.startsWith('INSERT INTO rate_limits')) {
      rateLimits.set(String(params[0]), {
        attempt_count: 1,
        window_start: Number(params[1]),
        blocked_until: 0,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('DELETE FROM rate_limits')) {
      rateLimits.delete(String(params[0]));
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO admin_audit_logs')) {
      auditLogs.push({
        id: params[0],
        admin_id: params[1],
        action_type: params[2],
        resource_type: params[3],
        resource_id: params[4],
        metadata_json: params[5],
        created_at: now,
      });
      return { first: null, results: [] };
    }

    // --- Shop Settings & Dashboard ---
    if (norm.startsWith('SELECT * FROM shop_settings WHERE id = 1')) {
      return { first: shopSettings, results: [shopSettings] };
    }
    if (norm.startsWith('SELECT COUNT(*) as total FROM shop_settings WHERE logo_url = ?')) {
      const count = shopSettings.logo_url === params[0] ? 1 : 0;
      return { first: { total: count }, results: [{ total: count }] };
    }

    // --- Categories ---
    if (norm.startsWith('INSERT INTO categories')) {
      if (categories.some((c) => c.slug === params[2])) {
        throw new Error('UNIQUE constraint failed: categories.slug');
      }
      categories.push({
        id: params[0],
        name: params[1],
        slug: params[2],
        description: params[3],
        image_url: params[4],
        is_active: params[5],
        sort_order: params[6],
        created_at: now,
        updated_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.includes('FROM categories WHERE id = ?')) {
      const found = categories.find((c) => c.id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.includes('FROM categories c')) {
      const activeOnly = norm.includes('WHERE c.is_active = 1');
      const rows = categories
        .filter((c) => !activeOnly || c.is_active === 1)
        .map((c) => ({
          ...c,
          product_count: products.filter((p) => p.category_id === c.id && p.is_available === 1).length,
        }));
      return { first: rows[0] ?? null, results: rows };
    }
    if (norm.startsWith('SELECT COUNT(*) as total FROM products WHERE category_id = ?')) {
      const total = products.filter((p) => p.category_id === params[0]).length;
      return { first: { total }, results: [{ total }] };
    }
    if (norm.startsWith('DELETE FROM categories WHERE id = ?')) {
      const idx = categories.findIndex((c) => c.id === params[0]);
      if (idx >= 0) categories.splice(idx, 1);
      return { first: null, results: [] };
    }
    if (norm.startsWith('SELECT COUNT(*) as total FROM categories WHERE image_url = ?')) {
      const total = categories.filter((c) => c.image_url === params[0]).length;
      return { first: { total }, results: [{ total }] };
    }

    // --- Products & Variants ---
    if (norm.startsWith('INSERT INTO products')) {
      if (products.some((p) => p.slug === params[2])) {
        throw new Error('UNIQUE constraint failed: products.slug');
      }
      products.push({
        id: params[0],
        name: params[1],
        slug: params[2],
        short_description: params[3],
        description: params[4],
        category_id: params[5],
        thumbnail_url: params[6],
        gallery_json: params[7],
        base_price: params[8],
        original_price: params[9],
        is_featured: params[10],
        is_bestseller: params[11],
        is_available: params[12],
        preparation_time: params[13],
        created_at: now,
        updated_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('UPDATE products SET')) {
      const id = params[13];
      const target = products.find((p) => p.id === id);
      if (target) {
        if (products.some((p) => p.slug === params[1] && p.id !== id)) {
          throw new Error('UNIQUE constraint failed: products.slug');
        }
        target.name = params[0];
        target.slug = params[1];
        target.short_description = params[2];
        target.description = params[3];
        target.category_id = params[4];
        target.thumbnail_url = params[5];
        target.gallery_json = params[6];
        target.base_price = params[7];
        target.original_price = params[8];
        target.is_featured = params[9];
        target.is_bestseller = params[10];
        target.is_available = params[11];
        target.preparation_time = params[12];
        target.updated_at = now;
      }
      return { first: null, results: [] };
    }
    if (norm.startsWith('DELETE FROM product_variants WHERE product_id = ?')) {
      for (let i = variants.length - 1; i >= 0; i--) {
        if (variants[i].product_id === params[0]) variants.splice(i, 1);
      }
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO product_variants')) {
      variants.push({
        id: params[0],
        product_id: params[1],
        size: params[2],
        flavour: params[3],
        egg_type: params[4],
        additional_price: params[5],
        is_available: params[6],
        created_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.includes('FROM products p INNER JOIN categories c ON c.id = p.category_id WHERE p.id = ? AND p.is_available = 1')) {
      const p = products.find((x) => x.id === params[0] && x.is_available === 1);
      if (!p) return { first: null, results: [] };
      const c = categories.find((cat) => cat.id === p.category_id && cat.is_active === 1);
      if (!c) return { first: null, results: [] };
      return { first: p, results: [p] };
    }
    if (norm.includes('FROM products p') && norm.includes('WHERE p.id = ?')) {
      const p = products.find((x) => x.id === params[0]);
      if (!p) return { first: null, results: [] };
      const c = categories.find((cat) => cat.id === p.category_id);
      const joined = { ...p, category_name: c?.name || '', category_slug: c?.slug || '' };
      return { first: joined, results: [joined] };
    }
    if (norm.includes('FROM products p') && norm.includes('WHERE p.slug = ?')) {
      const p = products.find((x) => x.slug === params[0] && x.is_available === 1);
      if (!p) return { first: null, results: [] };
      const c = categories.find((cat) => cat.id === p.category_id && cat.is_active === 1);
      if (!c) return { first: null, results: [] };
      const joined = { ...p, category_name: c.name, category_slug: c.slug };
      return { first: joined, results: [joined] };
    }
    if (norm.includes('FROM products p')) {
      const joined = products.map((p) => {
        const c = categories.find((cat) => cat.id === p.category_id);
        return { ...p, category_name: c?.name || '', category_slug: c?.slug || '' };
      });
      return { first: joined[0] ?? null, results: joined };
    }
    if (norm.includes('FROM product_variants WHERE product_id IN')) {
      const list = variants.filter((v) => params.includes(v.product_id));
      return { first: list[0] ?? null, results: list };
    }
    if (norm.includes('FROM product_variants WHERE product_id = ?')) {
      const list = variants.filter(
        (v) => v.product_id === params[0] && (!norm.includes('is_available = 1') || v.is_available === 1)
      );
      return { first: list[0] ?? null, results: list };
    }
    if (norm.startsWith('DELETE FROM products WHERE id = ?')) {
      const idx = products.findIndex((p) => p.id === params[0]);
      if (idx >= 0) products.splice(idx, 1);
      return { first: null, results: [] };
    }
    if (norm.startsWith('SELECT COUNT(*) as total FROM products WHERE thumbnail_url = ?')) {
      const url = String(params[0]);
      const total = products.filter(
        (p) => p.thumbnail_url === url || String(p.gallery_json || '').includes(url)
      ).length;
      return { first: { total }, results: [{ total }] };
    }

    // --- Image Assets ---
    if (norm.startsWith('INSERT INTO image_assets')) {
      const existingIdx = imageAssets.findIndex((a) => a.public_id === params[1]);
      const rec = {
        id: params[0],
        public_id: params[1],
        secure_url: params[2],
        folder: params[3],
        width: params[4],
        height: params[5],
        format: params[6],
        resource_type: params[7],
        bytes: params[8],
        created_by_admin_id: params[9],
        created_at: now,
      };
      if (existingIdx >= 0) imageAssets[existingIdx] = rec;
      else imageAssets.push(rec);
      return { first: null, results: [] };
    }
    if (norm.includes('FROM image_assets WHERE public_id = ?')) {
      const found = imageAssets.find((a) => a.public_id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.includes('FROM image_assets WHERE id = ?')) {
      const found = imageAssets.find((a) => a.id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.startsWith('DELETE FROM image_assets WHERE id = ?')) {
      const idx = imageAssets.findIndex((a) => a.id === params[0]);
      if (idx >= 0) imageAssets.splice(idx, 1);
      return { first: null, results: [] };
    }

    // --- Banners ---
    if (norm.startsWith('SELECT COUNT(*) as total FROM banners WHERE image_url = ?')) {
      const total = banners.filter((b) => b.image_url === params[0]).length;
      return { first: { total }, results: [{ total }] };
    }

    // --- Coupons ---
    if (norm.startsWith('INSERT INTO coupons')) {
      coupons.push({
        id: params[0],
        code: params[1],
        discount_type: params[2],
        discount_value: params[3],
        minimum_order: params[4],
        is_active: params[5],
        starts_at: params[6],
        expires_at: params[7],
        created_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.includes('FROM coupons WHERE UPPER(code) = ?')) {
      const found = coupons.find((c) => String(c.code).toUpperCase() === String(params[0]).toUpperCase()) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.includes('FROM coupons WHERE id = ?')) {
      const found = coupons.find((c) => c.id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }

    // --- Orders, Customers, Items, History, Payments ---
    if (norm.includes('FROM orders WHERE idempotency_key = ?')) {
      const found = orders.find((o) => o.idempotency_key === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.includes('FROM customers WHERE phone = ?')) {
      const found = customers.find((c) => c.phone === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.startsWith('INSERT INTO customers')) {
      customers.push({
        id: params[0],
        full_name: params[1],
        phone: params[2],
        email: params[3],
        created_at: now,
        updated_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('UPDATE customers')) {
      const target = customers.find((c) => c.id === params[2]);
      if (target) target.full_name = params[0];
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO orders')) {
      orders.push({
        id: params[0],
        order_number: params[1],
        customer_id: params[2],
        delivery_address: params[3],
        district: params[4],
        area: params[5],
        delivery_date: params[6],
        delivery_time: params[7],
        payment_method: params[8],
        payment_status: params[9],
        payment_reference: params[10],
        subtotal: params[11],
        delivery_charge: params[12],
        discount: params[13],
        total: params[14],
        coupon_code: params[15],
        order_notes: params[16],
        internal_notes: '',
        order_status: 'Pending',
        idempotency_key: params[17],
        created_at: now,
        updated_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO order_items')) {
      orderItems.push({
        id: params[0],
        order_id: params[1],
        product_id: params[2],
        variant_id: params[3],
        product_name_snapshot: params[4],
        size_snapshot: params[5],
        flavour_snapshot: params[6],
        egg_type_snapshot: params[7],
        unit_price: params[8],
        quantity: params[9],
        line_total: params[10],
        created_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO order_status_history')) {
      const hasExplicitPrev = norm.includes('VALUES (?, ?, ?, ?, ?, ?)');
      orderHistory.push({
        id: params[0],
        order_id: params[1],
        previous_status: hasExplicitPrev ? params[2] : null,
        new_status: hasExplicitPrev ? params[3] : 'Pending',
        note: hasExplicitPrev ? params[4] : 'Order placed via storefront checkout',
        changed_by_admin_id: hasExplicitPrev ? params[5] : null,
        created_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO payment_transactions')) {
      const isAdminVerify = params.length === 10;
      paymentTransactions.push({
        id: params[0],
        order_id: params[1],
        payment_method: params[2],
        payment_status: params[3],
        transaction_reference: params[4],
        sender_number: params[5],
        amount: params[6],
        verified_by_admin_id: isAdminVerify ? params[7] : null,
        verified_at: isAdminVerify ? params[8] : null,
        notes: isAdminVerify ? params[9] : params[7],
        created_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.includes('FROM orders o INNER JOIN customers c ON c.id = o.customer_id WHERE UPPER(o.order_number) = ?')) {
      const o = orders.find((x) => String(x.order_number).toUpperCase() === String(params[0]).toUpperCase());
      if (!o) return { first: null, results: [] };
      const c = customers.find((cust) => cust.id === o.customer_id);
      const joined = { ...o, customer_name: c?.full_name || '', customer_phone: c?.phone || '' };
      return { first: joined, results: [joined] };
    }
    if (norm.includes('FROM orders o INNER JOIN customers c ON c.id = o.customer_id WHERE o.id = ?')) {
      const o = orders.find((x) => x.id === params[0]);
      if (!o) return { first: null, results: [] };
      const c = customers.find((cust) => cust.id === o.customer_id);
      const joined = {
        ...o,
        customer_name: c?.full_name || '',
        customer_phone: c?.phone || '',
        customer_email: c?.email || '',
      };
      return { first: joined, results: [joined] };
    }
    if (norm.includes('SELECT id, order_number, order_status, internal_notes FROM orders WHERE id = ?')) {
      const found = orders.find((o) => o.id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.includes('SELECT id, order_number, payment_method, payment_status, total FROM orders WHERE id = ?')) {
      const found = orders.find((o) => o.id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.startsWith('UPDATE orders SET order_status = ?')) {
      const target = orders.find((o) => o.id === params[2]);
      if (target) {
        target.order_status = params[0];
        if (params[1] !== null && params[1] !== undefined) target.internal_notes = params[1];
      }
      return { first: null, results: [] };
    }
    if (norm.startsWith('UPDATE orders SET payment_status = ?')) {
      const target = orders.find((o) => o.id === params[3]);
      if (target) {
        target.payment_status = params[0];
        if (params[1]) target.payment_reference = params[1];
      }
      return { first: null, results: [] };
    }
    if (norm.includes('FROM order_items WHERE order_id = ?')) {
      const list = orderItems.filter((i) => i.order_id === params[0]);
      return { first: list[0] ?? null, results: list };
    }
    if (norm.includes('FROM order_status_history WHERE order_id = ?')) {
      const list = orderHistory.filter((h) => h.order_id === params[0]);
      return { first: list[0] ?? null, results: list };
    }
    if (norm.includes('FROM payment_transactions WHERE order_id = ?')) {
      const list = paymentTransactions.filter((t) => t.order_id === params[0]);
      return { first: list[0] ?? null, results: list };
    }

    // --- Dashboard Overview queries ---
    if (norm.includes('pending_orders') && norm.includes('FROM orders')) {
      const totalOrders = orders.length;
      const pendingOrders = orders.filter((o) => o.order_status === 'Pending').length;
      const confirmedOrders = orders.filter((o) => o.order_status === 'Confirmed').length;
      const deliveredOrders = orders.filter((o) => o.order_status === 'Delivered').length;
      return {
        first: {
          total_orders: totalOrders,
          pending_orders: pendingOrders,
          confirmed_orders: confirmedOrders,
          delivered_orders: deliveredOrders,
        },
        results: [],
      };
    }
    if (norm.includes('SELECT COUNT(*) as total FROM orders WHERE created_at LIKE ?')) {
      return { first: { total: orders.length }, results: [] };
    }
    if (norm.includes('COALESCE(SUM(total), 0) as total_minor') && norm.includes('FROM orders')) {
      const totalMinor = orders
        .filter((o) => o.order_status === 'Delivered' && o.payment_status === 'Paid')
        .reduce((sum, o) => sum + Number(o.total || 0), 0);
      return { first: { total_minor: totalMinor }, results: [] };
    }
    if (norm === 'SELECT COUNT(*) as total FROM products') {
      return { first: { total: products.length }, results: [] };
    }
    if (norm === 'SELECT COUNT(*) as total FROM products WHERE is_available = 1') {
      return { first: { total: products.filter((p) => p.is_available === 1).length }, results: [] };
    }
    if (norm === 'SELECT COUNT(*) as total FROM categories WHERE is_active = 1') {
      return { first: { total: categories.filter((c) => c.is_active === 1).length }, results: [] };
    }
    if (norm.includes('FROM custom_requests') && norm.includes('COUNT(*)')) {
      return { first: { total: customRequests.length }, results: [] };
    }
    if (norm.includes('FROM orders o INNER JOIN customers c ON c.id = o.customer_id ORDER BY o.created_at DESC')) {
      const joined = orders.map((o) => {
        const c = customers.find((cust) => cust.id === o.customer_id);
        return { ...o, customer_name: c?.full_name || '', customer_phone: c?.phone || '' };
      });
      return { first: joined[0] ?? null, results: joined };
    }
    if (norm.includes('FROM order_items oi INNER JOIN orders o ON o.id = oi.order_id')) {
      return { first: null, results: [] };
    }

    // --- Custom requests & Notes & Reviews ---
    if (norm.startsWith('INSERT INTO custom_requests')) {
      customRequests.push({
        id: params[0],
        customer_name: params[1],
        phone: params[2],
        cake_type: params[3],
        cake_size: params[4],
        flavour: params[5],
        egg_type: params[6],
        delivery_date: params[7],
        delivery_address: params[8],
        reference_image_url: params[9],
        special_instructions: params[10],
        status: 'New',
        created_at: now,
        updated_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.includes('FROM custom_requests WHERE id = ?')) {
      const found = customRequests.find((r) => r.id === params[0]) ?? null;
      return { first: found, results: found ? [found] : [] };
    }
    if (norm.includes('FROM custom_request_notes')) {
      return { first: null, results: customNotes.filter((n) => n.custom_request_id === params[0]) };
    }
    if (norm.includes('FROM reviews')) {
      return { first: null, results: reviews };
    }

    return { first: null, results: [] };
  }

  const makeStmt = (sql: string, bound: unknown[] = []): D1PreparedStatement => {
    const stmt: D1PreparedStatement & { _sql: string; _bound: unknown[] } = {
      _sql: sql,
      _bound: bound,
      bind: (...values: unknown[]) => makeStmt(sql, values),
      first: async <T>() => runQuery(sql, bound).first as T | null,
      run: async <T>(): Promise<D1Result<T>> => {
        runQuery(sql, bound);
        return { results: [], success: true, meta: {} };
      },
      all: async <T>(): Promise<D1Result<T>> => ({
        results: runQuery(sql, bound).results as T[],
        success: true,
        meta: {},
      }),
    };
    return stmt;
  };

  return {
    prepare: (query: string) => makeStmt(query),
    batch: async (statements: D1PreparedStatement[]) => {
      for (const s of statements) {
        await s.run();
      }
      return [];
    },
  };
}

function createPhase3TestEnv(): Env {
  return {
    DB: createPhase3MockD1(),
    SESSION_SIGNING_SECRET: 'test-signing-secret-must-be-at-least-32-chars',
    ADMIN_SETUP_SECRET: 'test-setup-secret-must-be-at-least-32-chars',
    ALLOWED_ORIGIN: 'http://localhost:3000',
    ENVIRONMENT: 'development',
    CLOUDINARY_CLOUD_NAME: 'maison-demo-cloud',
    CLOUDINARY_API_KEY: '123456789012345',
    CLOUDINARY_API_SECRET: 'super-secret-cloudinary-key-never-expose',
    CLOUDINARY_FOLDER_ROOT: 'maison-cake',
  };
}

async function provisionAndLoginAdmin(env: Env) {
  await handleApiRequest(
    new Request('http://localhost:8787/api/setup/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Setup-Secret': env.ADMIN_SETUP_SECRET,
      },
      body: JSON.stringify({
        email: 'admin@maisoncake.example.com',
        password: 'StrongShopPassword!2026',
      }),
    }),
    env
  );

  const loginRes = await handleApiRequest(
    new Request('http://localhost:8787/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@maisoncake.example.com',
        password: 'StrongShopPassword!2026',
      }),
    }),
    env
  );
  const cookie = (loginRes.headers.get('Set-Cookie') || '').split(';')[0];
  const json = (await loginRes.json()) as { data: { csrfToken: string } };
  return { cookie, csrfToken: json.data.csrfToken };
}

test('Phase 3 E-Commerce Lifecycle: catalog, signed Cloudinary, server checkout, tracking, transitions & revenue', async () => {
  const env = createPhase3TestEnv();
  const { cookie, csrfToken } = await provisionAndLoginAdmin(env);

  const adminHeaders = {
    Cookie: cookie,
    'X-CSRF-Token': csrfToken,
    'Content-Type': 'application/json',
  };

  // 1. Create Category + Confirm Cloudinary Image + Create Product with Variants
  const signRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/images/sign', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ category: 'products' }),
    }),
    env
  );
  assert.equal(signRes.status, 200);
  const signText = await signRes.text();
  // Ensure secret never leaks!
  assert.equal(signText.includes(env.CLOUDINARY_API_SECRET!), false);
  const signJson = JSON.parse(signText) as {
    data: { cloudName: string; apiKey: string; signature: string; folder: string };
  };
  assert.equal(signJson.data.cloudName, 'maison-demo-cloud');
  assert.equal(signJson.data.folder, 'maison-cake/products');
  assert.equal(signJson.data.signature.length, 40); // SHA-1 hex

  const secureUrl =
    'https://res.cloudinary.com/maison-demo-cloud/image/upload/v1700000000/maison-cake/products/rose-cake.jpg';

  const confirmRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/images/confirm', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        public_id: 'maison-cake/products/rose-cake',
        secure_url: secureUrl,
        folder: 'maison-cake/products',
        width: 1200,
        height: 900,
        format: 'jpg',
        bytes: 185000,
        resource_type: 'image',
      }),
    }),
    env
  );
  assert.equal(confirmRes.status, 201);
  const confirmJson = (await confirmRes.json()) as { data: { asset: { id: string } } };
  const assetId = confirmJson.data.asset.id;

  const catRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/categories', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Signature Cakes',
        slug: 'signature-cakes',
        description: 'Handcrafted artisan cakes',
        is_active: true,
        sort_order: 1,
      }),
    }),
    env
  );
  assert.equal(catRes.status, 201);
  const catJson = (await catRes.json()) as { data: { category: { id: string } } };
  const categoryId = catJson.data.category.id;

  const prodRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/products', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Damask Rose Pistachio Cake',
        slug: 'damask-rose-pistachio',
        category_id: categoryId,
        base_price: 1500,
        original_price: 1700,
        short_description: 'Cardamom sponge with rose cream',
        description: 'Three layers of aromatic rose pistachio cake.',
        thumbnail_url: secureUrl,
        gallery: [secureUrl],
        is_featured: true,
        is_bestseller: true,
        is_available: true,
        preparation_time: '24 hours advance notice',
        variants: [
          {
            size: '1 lb',
            flavour: 'Rose & Pistachio',
            egg_type: 'With Egg',
            additional_price: 0,
            is_available: true,
          },
          {
            size: '2 lb',
            flavour: 'Rose & Pistachio',
            egg_type: 'Eggless',
            additional_price: 1300,
            is_available: true,
          },
        ],
      }),
    }),
    env
  );
  assert.equal(prodRes.status, 201);
  const prodJson = (await prodRes.json()) as {
    data: { product: { id: string; basePrice: number; variants: unknown[] } };
  };
  const productId = prodJson.data.product.id;
  assert.equal(prodJson.data.product.basePrice, 1500);
  assert.equal(prodJson.data.product.variants.length, 2);

  // 2. Duplicate slug conflict -> 409; Category delete blocked while product exists -> 409
  const dupSlugRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/products', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        name: 'Another Cake',
        slug: 'damask-rose-pistachio',
        category_id: categoryId,
        base_price: 1200,
      }),
    }),
    env
  );
  assert.equal(dupSlugRes.status, 409);

  const catDelBlockedRes = await handleApiRequest(
    new Request(`http://localhost:8787/api/admin/categories/${categoryId}`, {
      method: 'DELETE',
      headers: adminHeaders,
    }),
    env
  );
  assert.equal(catDelBlockedRes.status, 409);

  // 3. Referenced Cloudinary image cannot be deleted -> 409
  const imgDelBlockedRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/images/delete', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ assetId }),
    }),
    env
  );
  assert.equal(imgDelBlockedRes.status, 409);

  // 4. Create active coupon + verify public coupon validation
  const couponRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/coupons', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        code: 'SWEET10',
        discount_type: 'Percentage',
        discount_value: 10,
        minimum_order: 1000,
        is_active: true,
      }),
    }),
    env
  );
  assert.equal(couponRes.status, 201);

  const validateCouponRes = await handleApiRequest(
    new Request('http://localhost:8787/api/public/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'sweet10', subtotal_bdt: 2800 }),
    }),
    env
  );
  assert.equal(validateCouponRes.status, 200);
  const couponCheck = (await validateCouponRes.json()) as { data: { discountBdt: number } };
  assert.equal(couponCheck.data.discountBdt, 280);

  // 5. Public checkout computes authoritative prices & delivery fee server-side and respects idempotency
  const orderBody = {
    full_name: 'Nadia Rahman',
    phone: '+8801712345678',
    email: 'nadia@example.com',
    delivery_address: 'House 12, Road 7, Banani',
    district: 'Dhaka',
    area: 'Banani',
    delivery_date: '2026-12-10',
    delivery_time: '2:00 PM – 5:00 PM',
    payment_method: 'bKash',
    payment_reference: 'TRX998877',
    sender_number: '01712345678',
    coupon_code: 'SWEET10',
    idempotency_key: 'checkout-idem-001',
    // Even if tampered client fields were included, server calculates from D1
    items: [
      {
        product_id: productId,
        size: '2 lb',
        flavour: 'Rose & Pistachio',
        egg_type: 'Eggless',
        quantity: 1,
      },
    ],
  };

  const orderRes = await handleApiRequest(
    new Request('http://localhost:8787/api/public/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderBody),
    }),
    env
  );
  assert.equal(orderRes.status, 201);
  const orderJson = (await orderRes.json()) as {
    data: {
      order: {
        id: string;
        orderNumber: string;
        subtotalBdt: number;
        deliveryChargeBdt: number;
        discountBdt: number;
        totalBdt: number;
        paymentStatus: string;
      };
    };
  };

  // Base 1500 + 1300 additional_price = 2800 subtotal; +120 inside Dhaka; -280 (10%) = 2640 total
  assert.equal(orderJson.data.order.subtotalBdt, 2800);
  assert.equal(orderJson.data.order.deliveryChargeBdt, 120);
  assert.equal(orderJson.data.order.discountBdt, 280);
  assert.equal(orderJson.data.order.totalBdt, 2640);
  assert.equal(orderJson.data.order.paymentStatus, 'Pending Verification');
  assert.match(orderJson.data.order.orderNumber, /^MC-\d{4}-\d{4}$/);

  const orderId = orderJson.data.order.id;
  const orderNumber = orderJson.data.order.orderNumber;

  // Replay with same idempotency_key returns same order without duplicating
  const replayRes = await handleApiRequest(
    new Request('http://localhost:8787/api/public/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderBody),
    }),
    env
  );
  const replayJson = (await replayRes.json()) as { data: { order: { id: string; deduplicated?: boolean } } };
  assert.equal(replayJson.data.order.id, orderId);
  assert.equal(replayJson.data.order.deduplicated, true);

  // 6. Order tracking requires matching normalized phone
  const wrongPhoneTrack = await handleApiRequest(
    new Request(`http://localhost:8787/api/public/orders/track?orderNumber=${orderNumber}&phone=01999999999`),
    env
  );
  assert.equal(wrongPhoneTrack.status, 404);

  const validTrack = await handleApiRequest(
    new Request(`http://localhost:8787/api/public/orders/track?orderNumber=${orderNumber}&phone=01712345678`),
    env
  );
  assert.equal(validTrack.status, 200);

  // 7. Revenue before Delivered+Paid must be 0
  const dashBefore = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/dashboard?range=30d', { headers: adminHeaders }),
    env
  );
  const dashBeforeJson = (await dashBefore.json()) as {
    data: { metrics: { totalRevenueBdt: number; pendingOrders: number } };
  };
  assert.equal(dashBeforeJson.data.metrics.pendingOrders, 1);
  assert.equal(dashBeforeJson.data.metrics.totalRevenueBdt, 0);

  // 8. Enforce state machine transitions (Pending -> Confirmed -> Preparing -> Ready -> Out -> Delivered; reject Delivered -> Pending)
  for (const status of [
    'Confirmed',
    'Preparing',
    'Ready for Delivery',
    'Out for Delivery',
    'Delivered',
  ]) {
    const stepRes = await handleApiRequest(
      new Request(`http://localhost:8787/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ status }),
      }),
      env
    );
    assert.equal(stepRes.status, 200);
  }

  const invalidRollbackRes = await handleApiRequest(
    new Request(`http://localhost:8787/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status: 'Pending' }),
    }),
    env
  );
  assert.equal(invalidRollbackRes.status, 409);

  // Verify payment as Paid -> Dashboard revenue now counts 2640 BDT
  const verifyPayRes = await handleApiRequest(
    new Request(`http://localhost:8787/api/admin/orders/${orderId}/payment`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({
        payment_status: 'Paid',
        transaction_reference: 'TRX998877',
        sender_number: '01712345678',
      }),
    }),
    env
  );
  assert.equal(verifyPayRes.status, 200);

  const dashAfter = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/dashboard?range=30d', { headers: adminHeaders }),
    env
  );
  const dashAfterJson = (await dashAfter.json()) as {
    data: { metrics: { totalRevenueBdt: number; deliveredOrders: number } };
  };
  assert.equal(dashAfterJson.data.metrics.deliveredOrders, 1);
  assert.equal(dashAfterJson.data.metrics.totalRevenueBdt, 2640);
});
