import { badRequest } from '../utils/errors.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LoginInput {
  email: string;
  password: string;
}

export interface SetupAdminInput {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export function validateEmail(email: unknown): string {
  if (typeof email !== 'string') {
    throw badRequest('Email address is required', 'VALIDATION_ERROR');
  }
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    throw badRequest('Please enter a valid email address', 'VALIDATION_ERROR');
  }
  return normalized;
}

export function validatePasswordStrength(password: unknown): string {
  if (typeof password !== 'string') {
    throw badRequest('Password is required', 'VALIDATION_ERROR');
  }
  if (password.length < 12 || password.length > 128) {
    throw badRequest(
      'Password must be between 12 and 128 characters',
      'WEAK_PASSWORD'
    );
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (!hasUpper || !hasLower || !hasDigit || !hasSpecial) {
    throw badRequest(
      'Password must include uppercase, lowercase, number, and special character',
      'WEAK_PASSWORD'
    );
  }
  return password;
}

export function validateLoginBody(body: unknown): LoginInput {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid request payload', 'VALIDATION_ERROR');
  }
  const record = body as Record<string, unknown>;
  const email = validateEmail(record.email);
  if (typeof record.password !== 'string' || record.password.length === 0 || record.password.length > 128) {
    throw badRequest('Email and password are required', 'VALIDATION_ERROR');
  }
  return { email, password: record.password };
}

export function validateSetupAdminBody(body: unknown): SetupAdminInput {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid request payload', 'VALIDATION_ERROR');
  }
  const record = body as Record<string, unknown>;
  return {
    email: validateEmail(record.email),
    password: validatePasswordStrength(record.password),
  };
}

export function validateChangePasswordBody(body: unknown): ChangePasswordInput {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid request payload', 'VALIDATION_ERROR');
  }
  const record = body as Record<string, unknown>;
  if (typeof record.currentPassword !== 'string' || !record.currentPassword) {
    throw badRequest('Current password is required', 'VALIDATION_ERROR');
  }
  const newPassword = validatePasswordStrength(record.newPassword);
  if (record.currentPassword === newPassword) {
    throw badRequest(
      'New password must differ from current password',
      'VALIDATION_ERROR'
    );
  }
  return {
    currentPassword: record.currentPassword,
    newPassword,
  };
}
