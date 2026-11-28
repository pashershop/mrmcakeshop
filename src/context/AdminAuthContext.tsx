import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  AdminUser,
  fetchCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from '@/src/lib/api/auth';
import { setCsrfToken } from '@/src/lib/api/client';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AdminAuthContextValue {
  status: AuthStatus;
  admin: AdminUser | null;
  login: (email: string, password: string) => Promise<AdminUser>;
  logout: () => Promise<void>;
  verifySession: () => Promise<boolean>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(
  undefined
);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  const verifySession = useCallback(async (): Promise<boolean> => {
    setStatus('loading');
    try {
      const currentAdmin = await fetchCurrentAdmin();
      setAdmin(currentAdmin);
      setStatus('authenticated');
      return true;
    } catch {
      setAdmin(null);
      setCsrfToken(null);
      setStatus('unauthenticated');
      return false;
    }
  }, []);

  useEffect(() => {
    void verifySession();
  }, [verifySession]);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await loginAdmin(email, password);
    setAdmin(loggedIn);
    setStatus('authenticated');
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    await logoutAdmin();
    setAdmin(null);
    setStatus('unauthenticated');
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        status,
        admin,
        login,
        logout,
        verifySession,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
