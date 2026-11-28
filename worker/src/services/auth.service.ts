import { AdminRepository } from '../repositories/admin.repository.ts';
import { AuthenticatedAdminContext } from '../types/api.ts';
import { Env } from '../types/env.ts';
import {
  constantTimeEqualStrings,
  generateId,
  hashPassword,
  verifyPassword,
} from '../utils/crypto.ts';
import { forbidden, gone, unauthorized } from '../utils/errors.ts';
import {
  validateChangePasswordBody,
  validateLoginBody,
  validateSetupAdminBody,
} from '../validators/auth.validator.ts';
import { SessionService } from './session.service.ts';

// Dummy hash used to equalize timing when email does not exist
const TIMING_EQUALIZER_HASH =
  'pbkdf2_sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export class AuthService {
  constructor(
    private readonly adminRepo: AdminRepository,
    private readonly sessionService: SessionService,
    private readonly env: Env
  ) {}

  async setupInitialAdmin(
    providedSetupSecret: string | null,
    body: unknown
  ): Promise<{ email: string }> {
    const expectedSecret = this.env.ADMIN_SETUP_SECRET || '';
    if (!expectedSecret || expectedSecret.length < 24) {
      throw forbidden('Initial setup is not configured on this environment', 'SETUP_UNAVAILABLE');
    }

    if (
      !providedSetupSecret ||
      !constantTimeEqualStrings(providedSetupSecret, expectedSecret)
    ) {
      throw forbidden('Invalid setup authorization', 'FORBIDDEN');
    }

    const existingCount = await this.adminRepo.countAdmins();
    if (existingCount > 0) {
      throw gone(
        'Initial administrator has already been provisioned. Setup endpoint is permanently disabled.',
        'SETUP_ALREADY_COMPLETED'
      );
    }

    const input = validateSetupAdminBody(body);
    const { storedHash, salt } = await hashPassword(input.password);

    await this.adminRepo.createInitialAdmin({
      id: generateId(),
      email: input.email,
      passwordHash: storedHash,
      passwordSalt: salt,
    });

    return { email: input.email };
  }

  async login(
    body: unknown,
    isHttps: boolean
  ): Promise<{
    admin: { id: string; email: string; lastLoginAt: string | null };
    csrfToken: string;
    setCookieHeader: string;
  }> {
    const input = validateLoginBody(body);
    const admin = await this.adminRepo.findByEmail(input.email);

    if (!admin) {
      // Equalize computation time without revealing whether email exists
      await verifyPassword(input.password, TIMING_EQUALIZER_HASH);
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const passwordValid = await verifyPassword(
      input.password,
      admin.password_hash,
      admin.password_salt
    );

    if (!passwordValid || admin.is_active !== 1) {
      throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    await this.adminRepo.updateLastLogin(admin.id);
    const updated = await this.adminRepo.findById(admin.id);

    const { setCookieHeader, csrfToken } = await this.sessionService.createSession(
      admin.id,
      isHttps
    );

    return {
      admin: {
        id: admin.id,
        email: admin.email,
        lastLoginAt: updated?.last_login_at ?? admin.last_login_at,
      },
      csrfToken,
      setCookieHeader,
    };
  }

  async logout(
    sessionId: string,
    isHttps: boolean
  ): Promise<{ clearCookieHeader: string }> {
    await this.adminRepo.deleteSessionById(sessionId);
    return {
      clearCookieHeader: this.sessionService.buildClearCookie(isHttps),
    };
  }

  async changePassword(
    auth: AuthenticatedAdminContext,
    body: unknown,
    isHttps: boolean
  ): Promise<{ csrfToken: string; setCookieHeader: string }> {
    const input = validateChangePasswordBody(body);
    const admin = await this.adminRepo.findById(auth.adminId);
    if (!admin || admin.is_active !== 1) {
      throw unauthorized('Account is unavailable', 'UNAUTHORIZED');
    }

    const currentValid = await verifyPassword(
      input.currentPassword,
      admin.password_hash,
      admin.password_salt
    );
    if (!currentValid) {
      throw unauthorized('Current password is incorrect', 'INVALID_CREDENTIALS');
    }

    const { storedHash, salt } = await hashPassword(input.newPassword);
    await this.adminRepo.updatePassword({
      adminId: admin.id,
      passwordHash: storedHash,
      passwordSalt: salt,
    });

    // Invalidate ALL prior sessions on password change
    await this.adminRepo.deleteAllSessionsForAdmin(admin.id);

    // Issue a fresh session for the active administrator
    return this.sessionService.createSession(admin.id, isHttps);
  }
}
