import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '@/src/context/AdminAuthContext';

export function AdminProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { status } = useAdminAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-serif text-xl text-[#633D3D]">Maison Cake</p>
          <p className="text-sm text-[#8A7770]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (status !== 'authenticated') {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
