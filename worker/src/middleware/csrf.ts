import { AuthenticatedAdminContext } from '../types/api.ts';
import { Env } from '../types/env.ts';
import { constantTimeEqualStrings, sha256Base64Url } from '../utils/crypto.ts';
import { forbidden } from '../utils/errors.ts';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function validateRequestOrigin(request: Request, env: Env): void {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
    return;
  }

  const requestUrl = new URL(request.url);
  const allowedOrigin = (env.ALLOWED_ORIGIN || '').trim();
  const origin = request.headers.get('Origin');

  if (origin) {
    const isAllowedConfigured = Boolean(allowedOrigin) && origin === allowedOrigin;
    const isSameOrigin = origin === requestUrl.origin;
    if (!isAllowedConfigured && !isSameOrigin) {
      throw forbidden('Request origin is not permitted', 'ORIGIN_MISMATCH');
    }
    return;
  }

  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (refOrigin !== allowedOrigin && refOrigin !== requestUrl.origin) {
        throw forbidden('Request referer is not permitted', 'ORIGIN_MISMATCH');
      }
      return;
    } catch {
      throw forbidden('Invalid request referer', 'ORIGIN_MISMATCH');
    }
  }

  // In production, block headerless cross-site browser POST forms by requiring X-Requested-With
  if (env.ENVIRONMENT === 'production') {
    const requestedWith = request.headers.get('X-Requested-With');
    if (requestedWith !== 'XMLHttpRequest') {
      throw forbidden('Request origin verification failed', 'ORIGIN_REQUIRED');
    }
  }
}

export async function verifyCsrfProtection(
  request: Request,
  env: Env,
  auth: AuthenticatedAdminContext
): Promise<void> {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
    return;
  }

  validateRequestOrigin(request, env);

  const csrfHeader = request.headers.get('X-CSRF-Token');
  if (!csrfHeader || csrfHeader.length > 256) {
    throw forbidden('Missing CSRF protection token', 'CSRF_INVALID');
  }

  const presentedHash = await sha256Base64Url(csrfHeader);
  if (!constantTimeEqualStrings(presentedHash, auth.csrfTokenHash)) {
    throw forbidden('Invalid CSRF protection token', 'CSRF_INVALID');
  }
}
