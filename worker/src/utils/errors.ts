export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function badRequest(message: string, code = 'BAD_REQUEST'): AppError {
  return new AppError(400, code, message);
}

export function unauthorized(
  message = 'Authentication required',
  code = 'UNAUTHORIZED'
): AppError {
  return new AppError(401, code, message);
}

export function forbidden(
  message = 'Access denied',
  code = 'FORBIDDEN'
): AppError {
  return new AppError(403, code, message);
}

export function notFound(
  message = 'Resource not found',
  code = 'NOT_FOUND'
): AppError {
  return new AppError(404, code, message);
}

export function conflict(
  message = 'Resource already exists',
  code = 'CONFLICT'
): AppError {
  return new AppError(409, code, message);
}

export function gone(
  message = 'Operation is no longer available',
  code = 'SETUP_DISABLED'
): AppError {
  return new AppError(410, code, message);
}

export function payloadTooLarge(
  message = 'Request payload exceeds size limit',
  code = 'PAYLOAD_TOO_LARGE'
): AppError {
  return new AppError(413, code, message);
}

export function tooManyRequests(
  retryAfterSeconds: number,
  message = 'Too many attempts. Please try again later.'
): AppError {
  return new AppError(429, 'RATE_LIMITED', message, retryAfterSeconds);
}
