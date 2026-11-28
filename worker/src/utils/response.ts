import { Env } from '../types/env.ts';
import { AppError } from './errors.ts';

export function buildSecurityHeaders(
  requestOrigin: string | null,
  env: Env,
  cacheControl = 'no-store, private'
): Headers {
  const headers = new Headers();
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Cache-Control', cacheControl);
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );
  headers.set(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'"
  );

  // Strict explicit-origin CORS (never wildcard with credentials)
  const allowedOrigin = (env.ALLOWED_ORIGIN || '').trim();
  if (requestOrigin && allowedOrigin && requestOrigin === allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', allowedOrigin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    );
    headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, X-CSRF-Token, X-Requested-With'
    );
    headers.set('Vary', 'Origin');
  }

  return headers;
}

export function jsonSuccess<T>(
  data: T,
  status = 200,
  requestOrigin: string | null = null,
  env?: Env,
  extraHeaders?: Record<string, string>,
  cacheControl?: string
): Response {
  const headers = env
    ? buildSecurityHeaders(requestOrigin, env, cacheControl)
    : new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': cacheControl || 'no-store, private',
      });

  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.append(k, v);
    }
  }

  return new Response(JSON.stringify({ success: true, data }), {
    status,
    headers,
  });
}

export function jsonError(
  error: unknown,
  requestOrigin: string | null = null,
  env?: Env,
  requestPath?: string
): Response {
  const headers = env
    ? buildSecurityHeaders(requestOrigin, env, 'no-store, private')
    : new Headers({
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, private',
      });

  if (error instanceof AppError) {
    if (error.retryAfterSeconds) {
      headers.set('Retry-After', String(error.retryAfterSeconds));
    }
    return new Response(
      JSON.stringify({
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      }),
      { status: error.status, headers }
    );
  }

  // Log only sanitized metadata for unexpected 500 failures (never log request bodies, cookies, tokens, or secrets)
  const errName = error instanceof Error ? error.name : 'UnknownError';
  const errMsg = error instanceof Error ? error.message.slice(0, 180) : 'Unhandled error';
  console.error(`[API 500] path=${requestPath || 'unknown'} type=${errName} msg=${errMsg}`);

  // Never leak stack traces or internal SQL errors
  return new Response(
    JSON.stringify({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred',
      },
    }),
    { status: 500, headers }
  );
}
