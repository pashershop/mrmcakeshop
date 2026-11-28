import { apiRequest, setCsrfToken } from './client';

export interface AdminUser {
  id: string;
  email: string;
  role?: 'SHOP_ADMIN';
  lastLoginAt: string | null;
}

interface LoginResponse {
  admin: AdminUser;
  csrfToken: string;
}

interface MeResponse {
  authenticated: boolean;
  admin: AdminUser;
  csrfToken: string;
}

interface ChangePasswordResponse {
  passwordUpdated: boolean;
  csrfToken: string;
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<AdminUser> {
  const data = await apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setCsrfToken(data.csrfToken);
  return data.admin;
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  const data = await apiRequest<MeResponse>('/api/auth/me', {
    method: 'GET',
  });
  setCsrfToken(data.csrfToken);
  return data.admin;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiRequest<{ loggedOut: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  } finally {
    setCsrfToken(null);
  }
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const data = await apiRequest<ChangePasswordResponse>(
    '/api/auth/change-password',
    {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }
  );
  setCsrfToken(data.csrfToken);
}
