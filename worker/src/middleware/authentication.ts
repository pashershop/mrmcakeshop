import { SessionService } from '../services/session.service.ts';
import { AuthenticatedAdminContext } from '../types/api.ts';

export async function authenticateAdmin(
  request: Request,
  sessionService: SessionService
): Promise<{ auth: AuthenticatedAdminContext; csrfToken: string }> {
  return sessionService.validateSessionFromRequest(request);
}
