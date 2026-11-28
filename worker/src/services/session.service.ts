import { AdminRepository } from '../repositories/admin.repository.ts';
import { AuthenticatedAdminContext } from '../types/api.ts';
import { Env } from '../types/env.ts';
import {
  generateId,
  generateRandomToken,
  hmacSha256Base64Url,
  sha256Base64Url,
} from '../utils/crypto.ts';
import { unauthorized } from '../utils/errors.ts';

export const SESSION_COOKIE_NAME = 'maison_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export function parseCookieHeader(
  cookieHeader: string | null,
  name: string
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export class SessionService {
  constructor(
    private readonly adminRepo: AdminRepository,
    private readonly env: Env
  ) {}

  private getSigningSecret(): string {
    if (!this.env.SESSION_SIGNING_SECRET || this.env.SESSION_SIGNING_SECRET.length < 16) {
      throw new Error('SESSION_SIGNING_SECRET is not configured');
    }
    return this.env.SESSION_SIGNING_SECRET;
  }

  async hashSessionToken(rawToken: string): Promise<string> {
    return hmacSha256Base64Url(this.getSigningSecret(), `session:${rawToken}`);
  }

  async deriveCsrfToken(sessionId: string, tokenHash: string): Promise<string> {
    return hmacSha256Base64Url(
      this.getSigningSecret(),
      `csrf:${sessionId}:${tokenHash}`
    );
  }

  private isCrossSiteHttps(isHttps: boolean): boolean {
    if (!isHttps || this.env.ENVIRONMENT !== 'production') return false;
    const allowed = (this.env.ALLOWED_ORIGIN || '').trim();
    return Boolean(allowed.startsWith('https://'));
  }

  buildSessionCookie(rawToken: string, isHttps: boolean): string {
    const secureFlag =
      isHttps || this.env.ENVIRONMENT === 'production' ? '; Secure' : '';
    const sameSite = this.isCrossSiteHttps(isHttps) ? 'None' : 'Lax';
    return `${SESSION_COOKIE_NAME}=${encodeURIComponent(
      rawToken
    )}; HttpOnly; Path=/; SameSite=${sameSite}; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
  }

  buildClearCookie(isHttps: boolean): string {
    const secureFlag =
      isHttps || this.env.ENVIRONMENT === 'production' ? '; Secure' : '';
    const sameSite = this.isCrossSiteHttps(isHttps) ? 'None' : 'Lax';
    return `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=${sameSite}; Max-Age=0${secureFlag}`;
  }

  async createSession(
    adminId: string,
    isHttps: boolean
  ): Promise<{ setCookieHeader: string; csrfToken: string }> {
    const sessionId = generateId();
    const rawToken = generateRandomToken(32);
    const tokenHash = await this.hashSessionToken(rawToken);
    const csrfToken = await this.deriveCsrfToken(sessionId, tokenHash);
    const csrfTokenHash = await sha256Base64Url(csrfToken);
    const expiresAt = new Date(
      Date.now() + SESSION_TTL_SECONDS * 1000
    ).toISOString();

    await this.adminRepo.createSession({
      id: sessionId,
      adminId,
      tokenHash,
      csrfTokenHash,
      expiresAt,
    });

    return {
      setCookieHeader: this.buildSessionCookie(rawToken, isHttps),
      csrfToken,
    };
  }

  async validateSessionFromRequest(
    request: Request
  ): Promise<{ auth: AuthenticatedAdminContext; csrfToken: string }> {
    const rawToken = parseCookieHeader(
      request.headers.get('Cookie'),
      SESSION_COOKIE_NAME
    );
    if (!rawToken) {
      throw unauthorized('Authentication required', 'UNAUTHORIZED');
    }

    const tokenHash = await this.hashSessionToken(rawToken);
    const session = await this.adminRepo.findSessionByTokenHash(tokenHash);
    if (!session) {
      throw unauthorized('Invalid or expired session', 'INVALID_SESSION');
    }

    const now = Date.now();
    const expiresMs = Date.parse(session.expires_at);
    if (!Number.isFinite(expiresMs) || expiresMs <= now) {
      await this.adminRepo.deleteSessionById(session.id);
      throw unauthorized('Session has expired', 'SESSION_EXPIRED');
    }

    const admin = await this.adminRepo.findById(session.admin_id);
    if (!admin || admin.is_active !== 1) {
      await this.adminRepo.deleteSessionById(session.id);
      throw unauthorized('Account is inactive or unavailable', 'INACTIVE_ACCOUNT');
    }

    await this.adminRepo.touchSession(session.id);
    const csrfToken = await this.deriveCsrfToken(session.id, session.token_hash);

    return {
      auth: {
        adminId: admin.id,
        email: admin.email,
        role: 'SHOP_ADMIN',
        sessionId: session.id,
        csrfTokenHash: session.csrf_token_hash,
        lastLoginAt: admin.last_login_at,
      },
      csrfToken,
    };
  }
}
