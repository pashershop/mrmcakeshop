import { Link } from 'react-router-dom';
import { BRAND_CONFIG } from '@/src/config/brand';
import { useStorefront } from '@/src/context/StorefrontContext';
import { optimizeCloudinaryUrl } from '@/src/lib/cloudinary';

interface BrandLogoProps {
  to?: string;
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ to = '/', variant = 'dark', size = 'md' }: BrandLogoProps) {
  const { shopSettings } = useStorefront();

  const sizeClasses = {
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-3xl',
  }[size];

  const colorClasses = variant === 'light' ? 'text-[#FFF9F3]' : 'text-[#633D3D]';
  const name = shopSettings.shop_name || BRAND_CONFIG.name;
  const logoUrl = shopSettings.logo_url ? optimizeCloudinaryUrl(shopSettings.logo_url, 200) : '';

  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.5 font-serif font-semibold tracking-tight whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 ${sizeClasses} ${colorClasses}`}
    >
      {logoUrl && (
        <img
          src={logoUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className="h-7 w-7 rounded-full object-cover border border-[#EDE3DC]/50"
        />
      )}
      <span>{name}</span>
    </Link>
  );
}
