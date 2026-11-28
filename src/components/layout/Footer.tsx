import { Instagram, Facebook, MapPin, Phone, Mail, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/src/components/common/BrandLogo';
import { BRAND_CONFIG } from '@/src/config/brand';
import { FOOTER_QUICK_LINKS, FOOTER_SUPPORT_LINKS } from '@/src/config/navigation';
import { useStorefront } from '@/src/context/StorefrontContext';

export function Footer() {
  const { shopSettings } = useStorefront();

  const acceptedPayments = [
    shopSettings.payment_settings.cash_on_delivery ? 'Cash on Delivery' : null,
    shopSettings.payment_settings.bkash ? 'bKash' : null,
    shopSettings.payment_settings.nagad ? 'Nagad' : null,
  ].filter((x): x is string => Boolean(x));

  return (
    <footer className="bg-[#292321] text-[#FFF9F3] border-t border-[#633D3D]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo variant="light" size="lg" />
            <p className="text-sm text-[#FFF9F3]/80 leading-relaxed max-w-sm">
              {shopSettings.tagline} {shopSettings.brand_description}
            </p>
            <div className="flex items-center gap-3 pt-1">
              {shopSettings.social_links.instagram && (
                <a
                  href={shopSettings.social_links.instagram}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-full border border-[#FFF9F3]/20 flex items-center justify-center text-[#FFF9F3]/80 hover:text-[#E8BFC2] hover:border-[#E8BFC2] transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {shopSettings.social_links.facebook && (
                <a
                  href={shopSettings.social_links.facebook}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 rounded-full border border-[#FFF9F3]/20 flex items-center justify-center text-[#FFF9F3]/80 hover:text-[#E8BFC2] hover:border-[#E8BFC2] transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {shopSettings.social_links.tiktok && (
                <a
                  href={shopSettings.social_links.tiktok}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="TikTok"
                  className="px-3 h-9 rounded-full border border-[#FFF9F3]/20 flex items-center justify-center text-xs text-[#FFF9F3]/80 hover:text-[#E8BFC2] hover:border-[#E8BFC2] transition-colors"
                >
                  TikTok
                </a>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-serif text-base font-medium text-[#FFF9F3]">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#FFF9F3]/75">
              {FOOTER_QUICK_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="hover:text-[#E8BFC2] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Support */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-serif text-base font-medium text-[#FFF9F3]">Customer Care</h3>
            <ul className="space-y-2.5 text-sm text-[#FFF9F3]/75">
              {FOOTER_SUPPORT_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="hover:text-[#E8BFC2] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Atelier & Contact */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-serif text-base font-medium text-[#FFF9F3]">Atelier & Contact</h3>
            <ul className="space-y-3 text-sm text-[#FFF9F3]/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E8BFC2] shrink-0 mt-0.5" />
                <span>{shopSettings.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#E8BFC2] shrink-0" />
                <span>{shopSettings.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#E8BFC2] shrink-0" />
                <span>{shopSettings.email}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#E8BFC2] shrink-0" />
                <span>{shopSettings.business_hours}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-[#FFF9F3]/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FFF9F3]/65">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>
              © {new Date().getFullYear()} {shopSettings.shop_name || BRAND_CONFIG.name}. All rights reserved.
            </span>
            <span aria-hidden="true">·</span>
            <Link to="/admin/login" className="hover:text-[#E8BFC2] transition-colors">
              Shop Admin
            </Link>
          </div>

          {acceptedPayments.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-[#FFF9F3]/75">
              <span className="text-[#FFF9F3]/50">Accepted Methods:</span>
              {acceptedPayments.map((method, idx) => (
                <span key={method} className="inline-flex items-center gap-3">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{method}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
