import { AdminRecord, SessionRecord } from '../types/api.ts';
import { D1Database } from '../types/env.ts';

export class AdminRepository {
  constructor(private readonly db: D1Database) {}

  async countAdmins(): Promise<number> {
    const row = await this.db
      .prepare('SELECT COUNT(*) as total FROM admins')
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async findByEmail(email: string): Promise<AdminRecord | null> {
    return this.db
      .prepare(
        `SELECT id, email, password_hash, password_salt, is_active, created_at, updated_at, last_login_at
         FROM admins WHERE email = ? LIMIT 1`
      )
      .bind(email)
      .first<AdminRecord>();
  }

  async findById(id: string): Promise<AdminRecord | null> {
    return this.db
      .prepare(
        `SELECT id, email, password_hash, password_salt, is_active, created_at, updated_at, last_login_at
         FROM admins WHERE id = ? LIMIT 1`
      )
      .bind(id)
      .first<AdminRecord>();
  }

  async createInitialAdmin(params: {
    id: string;
    email: string;
    passwordHash: string;
    passwordSalt: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO admins (id, email, password_hash, password_salt, is_active)
         VALUES (?, ?, ?, ?, 1)`
      )
      .bind(params.id, params.email, params.passwordHash, params.passwordSalt)
      .run();
  }

  async updateLastLogin(adminId: string): Promise<void> {
    await this.db
      .prepare(
        `UPDATE admins
         SET last_login_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(adminId)
      .run();
  }

  async updatePassword(params: {
    adminId: string;
    passwordHash: string;
    passwordSalt: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `UPDATE admins
         SET password_hash = ?,
             password_salt = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(params.passwordHash, params.passwordSalt, params.adminId)
      .run();
  }

  async createSession(params: {
    id: string;
    adminId: string;
    tokenHash: string;
    csrfTokenHash: string;
    expiresAt: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO sessions (id, admin_id, token_hash, csrf_token_hash, expires_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(
        params.id,
        params.adminId,
        params.tokenHash,
        params.csrfTokenHash,
        params.expiresAt
      )
      .run();
  }

  async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    return this.db
      .prepare(
        `SELECT id, admin_id, token_hash, csrf_token_hash, expires_at, created_at, last_activity_at
         FROM sessions WHERE token_hash = ? LIMIT 1`
      )
      .bind(tokenHash)
      .first<SessionRecord>();
  }

  async touchSession(sessionId: string): Promise<void> {
    await this.db
      .prepare(
        `UPDATE sessions
         SET last_activity_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(sessionId)
      .run();
  }

  async deleteSessionById(sessionId: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM sessions WHERE id = ?')
      .bind(sessionId)
      .run();
  }

  async deleteAllSessionsForAdmin(adminId: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM sessions WHERE admin_id = ?')
      .bind(adminId)
      .run();
  }

  async deleteExpiredSessions(nowIso: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM sessions WHERE expires_at <= ?')
      .bind(nowIso)
      .run();
  }
}
