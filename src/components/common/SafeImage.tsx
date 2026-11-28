import { useEffect, useState } from 'react';
import { CakeSlice } from 'lucide-react';
import { optimizeCloudinaryUrl } from '@/src/lib/cloudinary';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fallbackTitle?: string;
  optimizeWidth?: number;
}

/**
 * Reusable Media Component with Cloudinary `f_auto,q_auto` optimization,
 * referrerPolicy="no-referrer", and resilient fallback rendering.
 */
export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  loading = 'lazy',
  fallbackTitle,
  optimizeWidth = 900,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const resolvedSrc = src ? optimizeCloudinaryUrl(src, optimizeWidth) : '';

  if (hasError || !resolvedSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center bg-[#F7EFE8] text-[#633D3D] p-6 text-center border border-[#EDE3DC]"
      >
        <CakeSlice className="w-8 h-8 text-[#C98F94] mb-2" strokeWidth={1.5} />
        <span className="font-serif text-sm font-medium text-[#633D3D]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
