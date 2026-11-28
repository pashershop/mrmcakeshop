import React, { useEffect, useState } from 'react';
import {
  CakeSlice,
  ExternalLink,
  Grid2x2,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Settings,
  ShoppingBag,
  Sparkles,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { SeoHead } from '@/src/components/common/SeoHead';
import { ADMIN_NAV_LINKS, AdminNavItem } from '@/src/config/navigation';
import { useAdminAuth } from '@/src/context/AdminAuthContext';

const ICON_MAP: Record<AdminNavItem['iconName'], React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  CakeSlice,
  Grid2x2,
  ShoppingBag,
  Users,
  Sparkles,
  TicketPercent,
  MessageSquareQuote,
  Image,
  Settings,
};

interface AdminLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function AdminLayout({ title, children }: AdminLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      navigate('/admin/login', { replace: true });
    }
  };

  const navContent = (
    <nav aria-label="Shop Admin Navigation" className="space-y-1">
      {ADMIN_NAV_LINKS.map((item) => {
        const Icon = ICON_MAP[item.iconName];
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileNavOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#292321] text-[#FFF9F3]'
                  : 'text-[#633D3D] hover:bg-[#F7EFE8] hover:text-[#292321]'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#FFF9F3] text-[#292321] flex">
      <SeoHead
        title={`${title} — Shop Admin | Maison Cake`}
        description="Maison Cake protected shop operations panel."
        noIndex
      />
      <a href="#admin-main-content" className="skip-link">
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFFFF] border-r border-[#EDE3DC]">
        <div className="h-16 px-6 flex items-center justify-between border-b border-[#EDE3DC]">
          <BrandLogo to="/admin/dashboard" size="sm" />
          <span className="text-[11px] font-medium text-[#8A7770]">Shop Admin</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4">{navContent}</div>

        <div className="p-4 border-t border-[#EDE3DC] space-y-2">
          {admin?.email && (
            <p className="px-3.5 py-1 text-xs text-[#8A7770] truncate" title={admin.email}>
              {admin.email}
            </p>
          )}
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#633D3D] hover:bg-[#F7EFE8] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#8A7770] hover:bg-[#F7EFE8] hover:text-[#292321] transition-colors disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{loggingOut ? 'Signing Out...' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#FFF9F3]/95 backdrop-blur-md border-b border-[#EDE3DC] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg text-[#292321] hover:bg-[#F7EFE8]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#633D3D] truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#8A7770]">
              Shop Operations Portal
            </span>
            <Link
              to="/"
              className="px-3.5 py-1.5 text-xs font-medium border border-[#EDE3DC] bg-[#FFFFFF] text-[#633D3D] rounded-lg hover:bg-[#F7EFE8] transition-colors whitespace-nowrap"
            >
              Storefront
            </Link>
          </div>
        </header>

        <main
          id="admin-main-content"
          tabIndex={-1}
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto focus:outline-none"
        >
          {children}
        </main>
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#292321]/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 w-72 bg-[#FFFFFF] h-full flex flex-col border-r border-[#EDE3DC]">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#EDE3DC]">
              <BrandLogo to="/admin/dashboard" size="sm" />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close admin menu"
                className="p-1.5 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{navContent}</div>
            <div className="p-4 border-t border-[#EDE3DC] space-y-2">
              {admin?.email && (
                <p className="px-3.5 text-xs text-[#8A7770] truncate">{admin.email}</p>
              )}
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#8A7770] hover:text-[#292321]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{loggingOut ? 'Signing Out...' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
