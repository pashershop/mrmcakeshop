import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { STOREFRONT_MEDIA } from '@/src/config/brand';

export function CustomCakeBanner() {
  return (
    <section className="py-12 sm:py-16 bg-[#FFF9F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#F7EFE8] border border-[#EDE3DC] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-3">
              Bespoke Creations
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D] leading-tight text-balance">
              Your Dream Cake, Made Just for You.
            </h2>
            <p className="mt-4 text-base text-[#8A7770] leading-relaxed max-w-md">
              Have something special in mind? Let us create a cake that matches your
              imagination.
            </p>
            <div className="mt-8">
              <Link
                to="/custom-cake"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Design Your Cake</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[280px] sm:min-h-[340px]">
            <SafeImage
              src={STOREFRONT_MEDIA.customTier.url}
              alt={STOREFRONT_MEDIA.customTier.alt}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
