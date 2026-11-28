import assert from 'node:assert/strict';
import test from 'node:test';
import { handleApiRequest } from '../src/router.ts';
import { D1Database, D1PreparedStatement, D1Result, Env } from '../src/types/env.ts';

function createPhase4MockD1(): D1Database {
  const admins: Array<Record<string, unknown>> = [];
  const sessions: Array<Record<string, unknown>> = [];
  const rateLimits = new Map<string, { attempt_count: number; window_start: number; blocked_until: number }>();
  const newsletter: Array<{ id: string; email: string }> = [];
  const contactMessages: Array<Record<string, unknown>> = [];
  const customRequests: Array<Record<string, unknown>> = [];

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
      free_above_minor: 300000,
      minimum_order_minor: 0,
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
    if (norm.startsWith('SELECT * FROM shop_settings WHERE id = 1')) {
      return { first: shopSettings, results: [shopSettings] };
    }
    if (norm.startsWith('INSERT INTO newsletter_subscribers')) {
      if (!newsletter.some((n) => n.email === params[1])) {
        newsletter.push({ id: String(params[0]), email: String(params[1]) });
      }
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO contact_messages')) {
      contactMessages.push({
        id: params[0],
        name: params[1],
        email: params[2],
        phone: params[3],
        message: params[4],
        status: 'New',
        created_at: now,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO custom_requests')) {
      customRequests.push({
        id: params[0],
        reference_image_url: params[9],
      });
      return { first: null, results: [] };
    }
    return { first: null, results: [] };
  }

  const makeStmt = (sql: string, bound: unknown[] = []): D1PreparedStatement => ({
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
  });

  return {
    prepare: (query: string) => makeStmt(query),
    batch: async (statements: D1PreparedStatement[]) => {
      for (const s of statements) await s.run();
      return [];
    },
  };
}

function createProdEnv(): Env {
  return {
    DB: createPhase4MockD1(),
    SESSION_SIGNING_SECRET: 'prod-signing-secret-must-be-at-least-32-chars',
    ADMIN_SETUP_SECRET: 'prod-setup-secret-must-be-at-least-32-chars',
    ALLOWED_ORIGIN: 'https://maisoncake.example.com',
    ENVIRONMENT: 'production',
    CLOUDINARY_CLOUD_NAME: 'maison-prod-cloud',
    CLOUDINARY_API_KEY: '999888777666555',
    CLOUDINARY_API_SECRET: 'prod-secret-never-exposed',
    CLOUDINARY_FOLDER_ROOT: 'maison-cake',
  };
}

test('Phase 4 Security Audit: origin checks, private no-store vs public cache headers, newsletter/contact persistence, and image host enforcement', async () => {
  const env = createProdEnv();

  // 1. Setup admin via CLI secret (no Origin required for CLI setup)
  const setupRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/setup/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Setup-Secret': env.ADMIN_SETUP_SECRET,
      },
      body: JSON.stringify({
        email: 'owner@maisoncake.example.com',
        password: 'LuxuryPatisserie!2026',
      }),
    }),
    env
  );
  assert.equal(setupRes.status, 201);

  // 2. PoC: Headerless form-based POST to /api/auth/login without Origin or X-Requested-With in production is rejected (403)
  const csrfFormLogin = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@maisoncake.example.com',
        password: 'LuxuryPatisserie!2026',
      }),
    }),
    env
  );
  assert.equal(csrfFormLogin.status, 403);

  // 3. PoC: Cross-site evil origin rejected (403)
  const evilOriginRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/public/newsletter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil-attacker.example.com',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ email: 'guest@example.com' }),
    }),
    env
  );
  assert.equal(evilOriginRes.status, 403);

  // 4. Legitimate login succeeds and marks auth response `no-store, private`
  const loginRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maisoncake.example.com',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        email: 'owner@maisoncake.example.com',
        password: 'LuxuryPatisserie!2026',
      }),
    }),
    env
  );
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.headers.get('Cache-Control'), 'no-store, private');
  const cookie = (loginRes.headers.get('Set-Cookie') || '').split(';')[0];
  const loginJson = (await loginRes.json()) as { data: { csrfToken: string } };

  // 5. Public read-only endpoint uses controlled public caching; private admin endpoint stays strictly `no-store, private`
  const publicShopRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/public/shop'),
    env
  );
  assert.equal(publicShopRes.status, 200);
  assert.match(publicShopRes.headers.get('Cache-Control') || '', /public, max-age=60/);

  const adminSettingsRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/admin/shop-settings', {
      headers: { Cookie: cookie },
    }),
    env
  );
  assert.equal(adminSettingsRes.status, 200);
  assert.equal(adminSettingsRes.headers.get('Cache-Control'), 'no-store, private');

  // 6. PoC: Public custom request rejects untrusted arbitrary external image URLs when Cloudinary is configured
  const badImgCustomReq = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/public/custom-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maisoncake.example.com',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        customer_name: 'Amina',
        phone: '01711111111',
        cake_type: 'Birthday Cake',
        cake_size: '2 lb',
        flavour: 'Belgian Chocolate Truffle',
        egg_type: 'With Egg',
        delivery_date: '2026-12-20',
        delivery_address: 'Road 11, Banani, Dhaka',
        reference_image_url: 'https://untrusted-host.example.com/payload.png',
      }),
    }),
    env
  );
  assert.equal(badImgCustomReq.status, 400);

  // Trusted Cloudinary URL is accepted
  const goodImgCustomReq = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/public/custom-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maisoncake.example.com',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        customer_name: 'Amina',
        phone: '01711111111',
        cake_type: 'Birthday Cake',
        cake_size: '2 lb',
        flavour: 'Belgian Chocolate Truffle',
        egg_type: 'With Egg',
        delivery_date: '2026-12-20',
        delivery_address: 'Road 11, Banani, Dhaka',
        reference_image_url:
          'https://res.cloudinary.com/maison-prod-cloud/image/upload/v1/maison-cake/custom-requests/ref.jpg',
      }),
    }),
    env
  );
  assert.equal(goodImgCustomReq.status, 201);

  // 7. Public newsletter and contact form persist to D1
  const newsRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/public/newsletter', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maisoncake.example.com',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({ email: 'Sadia@Example.com' }),
    }),
    env
  );
  assert.equal(newsRes.status, 201);
  const newsJson = (await newsRes.json()) as { data: { subscribed: boolean; email: string } };
  assert.equal(newsJson.data.subscribed, true);
  assert.equal(newsJson.data.email, 'sadia@example.com');

  const contactRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/public/contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maisoncake.example.com',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        name: 'Tariq Mahmud',
        phone: '01812345678',
        email: 'tariq@example.com',
        message: 'Inquiry for a 3-tier botanical wedding cake in Gulshan.',
      }),
    }),
    env
  );
  assert.equal(contactRes.status, 201);

  // 8. Admin mutation without CSRF token fails even with valid cookie
  const missingCsrfRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/admin/banners', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maisoncake.example.com',
        Cookie: cookie,
      },
      body: JSON.stringify({ title: 'Winter Collection' }),
    }),
    env
  );
  assert.equal(missingCsrfRes.status, 403);

  // Verify CSRF token works properly
  const validAdminRes = await handleApiRequest(
    new Request('https://maisoncake.example.com/api/admin/shop-settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://maisoncake.example.com',
        Cookie: cookie,
        'X-CSRF-Token': loginJson.data.csrfToken,
      },
      body: JSON.stringify({
        shop_name: 'Maison Cake',
        tagline: 'Every Cake Tells a Sweet Story.',
      }),
    }),
    env
  );
  assert.equal(validAdminRes.status, 200);
});
