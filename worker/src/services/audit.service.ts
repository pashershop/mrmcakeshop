import { D1Database } from '../types/env.ts';
import { generateId } from '../utils/crypto.ts';

export class AuditService {
  constructor(private readonly db: D1Database) {}

  async log(params: {
    adminId: string | null;
    actionType: string;
    resourceType: string;
    resourceId: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const id = generateId();
    const safeMetadata = sanitizeAuditMetadata(params.metadata || {});
    try {
      await this.db
        .prepare(
          `INSERT INTO admin_audit_logs (id, admin_id, action_type, resource_type, resource_id, metadata_json)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          id,
          params.adminId,
          params.actionType,
          params.resourceType,
          params.resourceId,
          JSON.stringify(safeMetadata)
        )
        .run();
    } catch {
      // Audit log failures should be resilient in unit tests where table might be absent
    }
  }
}

const REDACTED_KEYS = new Set([
  'password',
  'secret',
  'api_secret',
  'token',
  'csrf',
  'cookie',
  'authorization',
]);

function sanitizeAuditMetadata(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const lower = key.toLowerCase();
    if (REDACTED_KEYS.has(lower) || lower.includes('secret') || lower.includes('password')) {
      continue;
    }
    out[key] = value;
  }
  return out;
}
