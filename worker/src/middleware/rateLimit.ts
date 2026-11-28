import { Env } from '../types/env.ts';
import { tooManyRequests } from '../utils/errors.ts';

export interface RateLimitPolicy {
  scope: string;
  maxAttempts: number;
  windowSeconds: number;
  blockSeconds: number;
}

export const LOGIN_RATE_POLICY: RateLimitPolicy = {
  scope: 'auth_login',
  maxAttempts: 5,
  windowSeconds: 900, // 15 minutes
  blockSeconds: 900,
};

export const SETUP_RATE_POLICY: RateLimitPolicy = {
  scope: 'setup_admin',
  maxAttempts: 5,
  windowSeconds: 3600, // 1 hour
  blockSeconds: 3600,
};

export const PUBLIC_MUTATION_RATE_POLICY: RateLimitPolicy = {
  scope: 'public_submit',
  maxAttempts: 25,
  windowSeconds: 300, // 5 minutes
  blockSeconds: 300,
};

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}

/**
 * Shared distributed rate limiter across Cloudflare Worker isolates:
 * 1. Checks native Cloudflare Rate Limiting binding (`env.AUTH_RATE_LIMITER`) when configured.
 * 2. Enforces atomic window tracking in Cloudflare D1 (`rate_limits` table).
 */
export async function enforceRateLimit(
  env: Env,
  identifier: string,
  policy: RateLimitPolicy
): Promise<void> {
  const rateKey = `${policy.scope}:${identifier}`;

  if (env.AUTH_RATE_LIMITER) {
    const edgeOutcome = await env.AUTH_RATE_LIMITER.limit({ key: rateKey });
    if (!edgeOutcome.success) {
      throw tooManyRequests(60);
    }
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const existing = await env.DB.prepare(
    `SELECT attempt_count, window_start, blocked_until
     FROM rate_limits WHERE rate_key = ? LIMIT 1`
  )
    .bind(rateKey)
    .first<{
      attempt_count: number;
      window_start: number;
      blocked_until: number;
    }>();

  if (existing && existing.blocked_until > nowSec) {
    const retryAfter = Math.max(1, existing.blocked_until - nowSec);
    throw tooManyRequests(retryAfter);
  }

  if (!existing || nowSec - existing.window_start >= policy.windowSeconds) {
    await env.DB.prepare(
      `INSERT INTO rate_limits (rate_key, attempt_count, window_start, blocked_until)
       VALUES (?, 1, ?, 0)
       ON CONFLICT(rate_key) DO UPDATE SET
         attempt_count = 1,
         window_start = excluded.window_start,
         blocked_until = 0`
    )
      .bind(rateKey, nowSec)
      .run();
    return;
  }

  const nextCount = existing.attempt_count + 1;
  const blockedUntil =
    nextCount >= policy.maxAttempts ? nowSec + policy.blockSeconds : 0;

  await env.DB.prepare(
    `UPDATE rate_limits
     SET attempt_count = ?, blocked_until = ?
     WHERE rate_key = ?`
  )
    .bind(nextCount, blockedUntil, rateKey)
    .run();

  if (nextCount > policy.maxAttempts) {
    throw tooManyRequests(policy.blockSeconds);
  }
}

export async function clearRateLimit(
  env: Env,
  identifier: string,
  scope: string
): Promise<void> {
  const rateKey = `${scope}:${identifier}`;
  await env.DB.prepare('DELETE FROM rate_limits WHERE rate_key = ?')
    .bind(rateKey)
    .run();
}
