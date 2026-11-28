import React from 'react';
import { Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnnouncementBar } from '@/src/components/layout/AnnouncementBar';
import { Footer } from '@/src/components/layout/Footer';
import { Navbar } from '@/src/components/layout/Navbar';
import { WishlistDrawer } from '@/src/components/layout/WishlistDrawer';
import { useCart } from '@/src/context/CartContext';

export function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const { toastMessage, dismissToast } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F3] text-[#292321]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <AnnouncementBar />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer />
      <WishlistDrawer />

      {/* Cart Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#292321] text-[#FFF9F3] px-4 py-3.5 rounded-xl shadow-lg border border-[#633D3D]/40 flex items-center gap-3"
        >
          <span className="w-6 h-6 rounded-full bg-[#C98F94] text-[#FFFFFF] flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </span>
          <div className="flex-1 text-xs sm:text-sm leading-snug">
            <p>{toastMessage}</p>
            <Link
              to="/cart"
              onClick={dismissToast}
              className="inline-block mt-1 text-xs font-medium text-[#E8BFC2] underline underline-offset-2 hover:text-[#FFF9F3]"
            >
              View Bag & Checkout
            </Link>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Close notification"
            className="text-[#FFF9F3]/70 hover:text-[#FFF9F3] p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
