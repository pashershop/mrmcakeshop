import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { STOREFRONT_MEDIA } from '@/src/config/brand';

export function BrandStorySection() {
  return (
    <section className="py-16 sm:py-24 bg-[#FFF9F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4 sm:gap-6">
            <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={STOREFRONT_MEDIA.artisanCraft.url}
                alt={STOREFRONT_MEDIA.artisanCraft.alt}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC] mt-8">
              <SafeImage
                src={STOREFRONT_MEDIA.vanillaRose.url}
                alt={STOREFRONT_MEDIA.vanillaRose.alt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94]">
              Our Patisserie Ethos
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D] leading-tight text-balance">
              Made with Passion, Baked with Love.
            </h2>
            <p className="text-base text-[#8A7770] leading-relaxed">
              Every celebration deserves a centrepiece crafted without shortcuts. At Maison Cake,
              each sponge is whisked fresh, layered with velvety whipped cream or tempered
              chocolate ganache, and finished by hand in calm, measured batches.
            </p>
            <p className="text-base text-[#8A7770] leading-relaxed">
              From intimate afternoon bento gifts to multi-tier wedding tables, we focus on
              harmonious sweetness, tender crumb, and understated floral beauty.
            </p>
            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#292321] border-b border-[#633D3D] pb-1 hover:text-[#633D3D] transition-colors"
              >
                <span>Read Our Story</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
