import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { SeoHead } from '@/src/components/common/SeoHead';
import { useAdminAuth } from '@/src/context/AdminAuthContext';
import { ApiClientError } from '@/src/lib/api/client';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { status, login } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (status === 'authenticated') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await login(trimmedEmail, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to complete sign-in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between px-4 py-8 sm:px-6">
      <SeoHead
        title="Administrator Sign In — Maison Cake"
        description="Maison Cake shop administration portal."
        canonicalPath="/admin/login"
        noIndex
      />
      <div className="max-w-md w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#633D3D] hover:text-[#292321] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Storefront</span>
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto my-8 bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-7 sm:p-10 shadow-[0_12px_32px_rgba(41,35,33,0.05)]">
        <div className="text-center mb-8">
          <BrandLogo to="/" size="lg" />
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mt-3">
            Shop Management Portal
          </p>
          <h1 className="font-serif text-2xl font-semibold text-[#292321] mt-1">
            Administrator Sign In
          </h1>
        </div>

        <div className="mb-6 p-3.5 rounded-xl bg-[#F7EFE8] border border-[#EDE3DC] flex items-start gap-2.5 text-xs text-[#633D3D]">
          <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#C98F94]" />
          <p className="leading-relaxed">
            Protected by Cloudflare Workers session authentication. Only the authorized
            shop administrator account can sign in.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-[#E8BFC2]/25 border border-[#C98F94] flex items-start gap-2.5 text-xs text-[#633D3D]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#633D3D]" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-medium text-[#292321] mb-1.5"
            >
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              disabled={isSubmitting}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg text-[#292321] focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-[#292321] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                disabled={isSubmitting}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Enter your password"
                className="w-full pl-4 pr-11 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg text-[#292321] focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A7770] hover:text-[#292321] p-1"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors disabled:opacity-60"
          >
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>

      <p className="text-center text-xs text-[#8A7770]">
        Shop-level administration portal.
      </p>
    </div>
  );
}
