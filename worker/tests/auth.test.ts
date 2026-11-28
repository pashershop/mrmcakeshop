import assert from 'node:assert/strict';
import test from 'node:test';
import { requireAdminPermission, hasPermission } from '../src/middleware/authorization.ts';
import { handleApiRequest } from '../src/router.ts';
import { D1Database, D1PreparedStatement, D1Result, Env } from '../src/types/env.ts';
import {
  constantTimeEqualStrings,
  hashPassword,
  verifyPassword,
} from '../src/utils/crypto.ts';

/**
 * Minimal in-memory mock of Cloudflare D1 for unit testing Worker auth/authz flows.
 */
function createMockD1(): D1Database {
  const admins: Array<Record<string, unknown>> = [];
  const sessions: Array<Record<string, unknown>> = [];
  const rateLimits = new Map<string, { attempt_count: number; window_start: number; blocked_until: number }>();

  function runQuery(sql: string, params: unknown[]) {
    const norm = sql.replace(/\s+/g, ' ').trim();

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
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_login_at: null,
      });
      return { first: null, results: [] };
    }
    if (norm.startsWith('UPDATE admins SET last_login_at')) {
      const target = admins.find((a) => a.id === params[0]);
      if (target) target.last_login_at = new Date().toISOString();
      return { first: null, results: [] };
    }
    if (norm.startsWith('UPDATE admins SET password_hash')) {
      const target = admins.find((a) => a.id === params[2]);
      if (target) {
        target.password_hash = params[0];
        target.password_salt = params[1];
      }
      return { first: null, results: [] };
    }
    if (norm.startsWith('INSERT INTO sessions')) {
      sessions.push({
        id: params[0],
        admin_id: params[1],
        token_hash: params[2],
        csrf_token_hash: params[3],
        expires_at: params[4],
        created_at: new Date().toISOString(),
        last_activity_at: new Date().toISOString(),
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
    if (norm.startsWith('DELETE FROM sessions WHERE id = ?')) {
      const idx = sessions.findIndex((s) => s.id === params[0]);
      if (idx >= 0) sessions.splice(idx, 1);
      return { first: null, results: [] };
    }
    if (norm.startsWith('DELETE FROM sessions WHERE admin_id = ?')) {
      for (let i = sessions.length - 1; i >= 0; i--) {
        if (sessions[i].admin_id === params[0]) sessions.splice(i, 1);
      }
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
    if (norm.startsWith('UPDATE rate_limits')) {
      const key = String(params[2]);
      const prev = rateLimits.get(key);
      if (prev) {
        prev.attempt_count = Number(params[0]);
        prev.blocked_until = Number(params[1]);
      }
      return { first: null, results: [] };
    }
    if (norm.startsWith('DELETE FROM rate_limits')) {
      rateLimits.delete(String(params[0]));
      return { first: null, results: [] };
    }

    return { first: null, results: [] };
  }

  const makeStmt = (sql: string, bound: unknown[] = []): D1PreparedStatement => ({
    bind: (...values: unknown[]) => makeStmt(sql, values),
    first: async <T>() => runQuery(sql, bound).first as T | null,
    run: async <T>(): Promise<D1Result<T>> => {
      runQuery(sql, bound);
      return {
        results: [],
        success: true,
        meta: {},
      };
    },
    all: async <T>(): Promise<D1Result<T>> => ({
      results: runQuery(sql, bound).results as T[],
      success: true,
      meta: {},
    }),
  });

  return {
    prepare: (query: string) => makeStmt(query),
    batch: async () => [],
  };
}

function createTestEnv(): Env {
  return {
    DB: createMockD1(),
    SESSION_SIGNING_SECRET: 'test-signing-secret-must-be-at-least-32-chars',
    ADMIN_SETUP_SECRET: 'test-setup-secret-must-be-at-least-32-chars',
    ALLOWED_ORIGIN: 'http://localhost:3000',
    ENVIRONMENT: 'development',
  };
}

test('PBKDF2-SHA-256 hashes with unique salt and verifies accurately', async () => {
  const pw = 'LuxuryPatisserie#2026!';
  const a = await hashPassword(pw);
  const b = await hashPassword(pw);

  assert.notEqual(a.storedHash, b.storedHash);
  assert.notEqual(a.salt, b.salt);
  assert.equal(a.storedHash.startsWith('pbkdf2_sha256$100000$'), true);

  assert.equal(await verifyPassword(pw, a.storedHash, a.salt), true);
  assert.equal(await verifyPassword('WrongPassword#2026!', a.storedHash, a.salt), false);
});

test('constantTimeEqualStrings matches identical strings and rejects mismatches', () => {
  assert.equal(constantTimeEqualStrings('abc123', 'abc123'), true);
  assert.equal(constantTimeEqualStrings('abc123', 'abc124'), false);
  assert.equal(constantTimeEqualStrings('abc123', 'abc1234'), false);
});

test('Authorization enforces role permission boundaries', () => {
  assert.equal(hasPermission('PUBLIC', 'public:read_products'), true);
  assert.equal(hasPermission('PUBLIC', 'admin:manage_products'), false);
  assert.equal(hasPermission('SHOP_ADMIN', 'admin:manage_settings'), true);
  assert.equal(hasPermission('INFRASTRUCTURE_OWNER', 'admin:manage_settings'), false);

  assert.throws(
    () => requireAdminPermission(undefined, 'admin:read_dashboard'),
    (err: unknown) => err instanceof Error && err.message.includes('Authentication')
  );
});

test('Initial setup succeeds once, blocks repeat attempts, and supports full auth lifecycle', async () => {
  const env = createTestEnv();

  // 1. Unauthenticated protected route returns 401
  const unauthRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/dashboard'),
    env
  );
  assert.equal(unauthRes.status, 401);

  // 2. Setup with wrong secret returns 403
  const badSetupRes = await handleApiRequest(
    new Request('http://localhost:8787/api/setup/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Setup-Secret': 'wrong-secret',
      },
      body: JSON.stringify({
        email: 'owner@maisoncake.example.com',
        password: 'StrongShopPassword!2026',
      }),
    }),
    env
  );
  assert.equal(badSetupRes.status, 403);

  // 3. Initial setup succeeds once
  const setupRes = await handleApiRequest(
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
  assert.equal(setupRes.status, 201);

  // 4. Repeated setup returns 410 Gone
  const repeatSetupRes = await handleApiRequest(
    new Request('http://localhost:8787/api/setup/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Setup-Secret': env.ADMIN_SETUP_SECRET,
      },
      body: JSON.stringify({
        email: 'second@maisoncake.example.com',
        password: 'AnotherStrongPassword!2026',
      }),
    }),
    env
  );
  assert.equal(repeatSetupRes.status, 410);

  // 5. Invalid password rejected with generic 401
  const badLoginRes = await handleApiRequest(
    new Request('http://localhost:8787/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@maisoncake.example.com',
        password: 'WrongPassword!2026',
      }),
    }),
    env
  );
  assert.equal(badLoginRes.status, 401);

  // 6. Valid login sets HttpOnly cookie and returns CSRF token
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
  assert.equal(loginRes.status, 200);
  const cookieHeader = loginRes.headers.get('Set-Cookie') || '';
  assert.equal(cookieHeader.includes('HttpOnly'), true);
  assert.equal(cookieHeader.includes('SameSite=Lax'), true);

  const sessionCookie = cookieHeader.split(';')[0];
  const loginJson = (await loginRes.json()) as {
    success: boolean;
    data: { csrfToken: string };
  };
  const csrfToken = loginJson.data.csrfToken;

  // 7. GET /api/auth/me succeeds with valid cookie
  const meRes = await handleApiRequest(
    new Request('http://localhost:8787/api/auth/me', {
      headers: { Cookie: sessionCookie },
    }),
    env
  );
  assert.equal(meRes.status, 200);

  // 8. State-changing admin route without CSRF token returns 403
  const missingCsrfRes = await handleApiRequest(
    new Request('http://localhost:8787/api/admin/shop-settings', {
      method: 'PUT',
      headers: {
        Cookie: sessionCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ shop_name: 'Maison Cake', tagline: 'Updated' }),
    }),
    env
  );
  assert.equal(missingCsrfRes.status, 403);

  // 9. Password change invalidates old session and issues new cookie
  const changePwRes = await handleApiRequest(
    new Request('http://localhost:8787/api/auth/change-password', {
      method: 'POST',
      headers: {
        Cookie: sessionCookie,
        'X-CSRF-Token': csrfToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentPassword: 'StrongShopPassword!2026',
        newPassword: 'UpdatedShopPassword!2026',
      }),
    }),
    env
  );
  assert.equal(changePwRes.status, 200);
  const newSessionCookie = (changePwRes.headers.get('Set-Cookie') || '').split(';')[0];

  // Old session cookie is now rejected
  const staleMeRes = await handleApiRequest(
    new Request('http://localhost:8787/api/auth/me', {
      headers: { Cookie: sessionCookie },
    }),
    env
  );
  assert.equal(staleMeRes.status, 401);

  // New session cookie works
  const freshMeRes = await handleApiRequest(
    new Request('http://localhost:8787/api/auth/me', {
      headers: { Cookie: newSessionCookie },
    }),
    env
  );
  assert.equal(freshMeRes.status, 200);
});
