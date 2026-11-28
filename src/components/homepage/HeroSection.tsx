import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { BRAND_CONFIG, STOREFRONT_MEDIA } from '@/src/config/brand';
import { useStorefront } from '@/src/context/StorefrontContext';

export function HeroSection() {
  const { banners, shopSettings } = useStorefront();
  const activeBanner = banners[0];

  const headline = activeBanner?.title || shopSettings.tagline || BRAND_CONFIG.tagline;
  const subcopy =
    activeBanner?.subtitle ||
    shopSettings.brand_description ||
    'Discover handcrafted cakes made with love, premium ingredients, and extraordinary attention to detail.';
  const heroImageUrl = activeBanner?.imageUrl || STOREFRONT_MEDIA.heroStrawberry.url;
  const heroImageAlt = activeBanner?.title || STOREFRONT_MEDIA.heroStrawberry.alt;
  const ctaLabel = activeBanner?.buttonText || 'Explore Our Cakes';
  const ctaLink = activeBanner?.buttonLink || '/cakes';

  return (
    <section className="bg-[#FFF9F3] border-b border-[#EDE3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Editorial Copy */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#C98F94] mb-4">
              Artisanal Patisserie · {shopSettings.district ? `${shopSettings.district}, Bangladesh` : BRAND_CONFIG.location}
            </p>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold text-[#633D3D] leading-[1.12] tracking-tight text-balance">
              {headline}
            </h1>

            <p className="font-bengali text-lg sm:text-xl text-[#633D3D]/85 mt-4 leading-relaxed">
              {BRAND_CONFIG.bengaliSubtitle}
            </p>

            <p className="mt-5 text-base sm:text-lg text-[#8A7770] leading-relaxed max-w-xl">
              {subcopy}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={ctaLink}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/custom-cake"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-transparent border border-[#633D3D]/35 text-[#633D3D] text-sm font-medium rounded-lg hover:bg-[#F7EFE8] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Create Your Cake</span>
              </Link>
            </div>
          </motion.div>

          {/* Hero Photography */}
          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative h-full min-h-[300px] sm:min-h-[400px] lg:min-h-[480px] rounded-2xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={heroImageUrl}
                alt={heroImageAlt}
                loading="eager"
                optimizeWidth={1200}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
