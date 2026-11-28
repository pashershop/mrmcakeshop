import React, { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { PRIMARY_NAV_LINKS } from '@/src/config/navigation';
import { useCart } from '@/src/context/CartContext';
import { useWishlist } from '@/src/context/WishlistContext';

export function Navbar() {
  const { itemCount } = useCart();
  const { wishlistCount, openDrawer } = useWishlist();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`/cakes?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/cakes');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFF9F3]/95 backdrop-blur-md border-b border-[#EDE3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <BrandLogo size="md" />

        {/* Zone 2: Desktop Single-Line Navigation */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#633D3D]"
        >
          {PRIMARY_NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#292321] ${
                  isActive
                    ? 'text-[#292321] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-[#C98F94]'
                    : 'text-[#633D3D]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Interactive Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search cakes"
            aria-expanded={searchOpen}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#292321] hover:bg-[#F7EFE8] transition-colors"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open wishlist (${wishlistCount} saved)`}
            className="relative hidden sm:flex w-10 h-10 rounded-full items-center justify-center text-[#292321] hover:bg-[#F7EFE8] transition-colors"
          >
            <Heart className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {wishlistCount > 0 && (
              <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#C98F94] text-[#FFFFFF] text-[10px] font-medium flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <Link
            to="/cart"
            aria-label={`Shopping bag (${itemCount} items)`}
            className="relative w-10 h-10 rounded-full flex items-center justify-center text-[#292321] hover:bg-[#F7EFE8] transition-colors"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
            {itemCount > 0 && (
              <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#292321] text-[#FFF9F3] text-[10px] font-medium flex items-center justify-center tabular-nums">
                {itemCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-[#292321] hover:bg-[#F7EFE8] transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.75} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#EDE3DC] bg-[#FFF9F3] px-4 sm:px-6 lg:px-8 py-3">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-2xl mx-auto flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chocolate truffle, strawberry, bento..."
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#292321] placeholder:text-[#8A7770] focus:outline-none focus:border-[#633D3D]"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium bg-[#292321] text-[#FFF9F3] rounded-lg hover:bg-[#633D3D] transition-colors whitespace-nowrap shrink-0"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-2.5 text-[#8A7770] hover:text-[#292321]"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#EDE3DC] bg-[#FFF9F3] px-4 py-5 space-y-1">
          {PRIMARY_NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-[#F7EFE8] text-[#292321]'
                    : 'text-[#633D3D] hover:bg-[#F7EFE8]/60'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <div className="pt-3 mt-3 border-t border-[#EDE3DC] flex items-center justify-between px-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openDrawer();
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#633D3D] py-2"
            >
              <Heart className="w-4 h-4 text-[#C98F94]" />
              <span>Wishlist ({wishlistCount})</span>
            </button>
            <Link
              to="/track-order"
              onClick={() => setMobileMenuOpen(false)}
              className="text-sm font-medium text-[#633D3D] py-2"
            >
              Track Order
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
