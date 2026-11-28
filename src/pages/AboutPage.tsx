import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { SeoHead } from '@/src/components/common/SeoHead';
import { BRAND_CONFIG, STOREFRONT_MEDIA } from '@/src/config/brand';
import { useStorefront } from '@/src/context/StorefrontContext';

export function AboutPage() {
  const { shopSettings } = useStorefront();

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title={`Our Story — ${shopSettings.shop_name} | Luxury Patisserie in Dhaka`}
        description="Learn about Maison Cake, our Dhaka pastry atelier, thoughtful pantry ingredients, egg and eggless sponge craft, and made-to-order celebration cakes."
        canonicalPath="/about"
        image={STOREFRONT_MEDIA.artisanCraft.url}
      />
      {/* Hero Header */}
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-3">
            About {BRAND_CONFIG.name}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#633D3D] leading-tight text-balance">
            Crafted Slowly for Life’s Warmest Gatherings
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#8A7770] max-w-2xl mx-auto leading-relaxed">
            {BRAND_CONFIG.tagline} We believe a celebration cake should feel personal,
            balanced on the palate, and serene on the table.
          </p>
        </div>
      </section>

      {/* Our Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 aspect-[4/3] rounded-2xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
            <SafeImage
              src={STOREFRONT_MEDIA.artisanCraft.url}
              alt={STOREFRONT_MEDIA.artisanCraft.alt}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94]">
              01. Our Story
            </p>
            <h2 className="font-serif text-3xl font-semibold text-[#633D3D]">
              A Quiet Atelier Built Around Celebration
            </h2>
            <p className="text-base text-[#8A7770] leading-relaxed">
              {BRAND_CONFIG.name} began with a simple wish: to bring timeless patisserie
              craftsmanship and gentle, refined flavour profiles to celebrations across
              Bangladesh. Instead of rushing mass production, every cake is prepared to
              order for a specific table and a specific moment.
            </p>
            <p className="text-base text-[#8A7770] leading-relaxed">
              From intimate Korean bento boxes to multi-tier floral wedding centerpieces, our
              Dhaka pastry kitchen bakes in small, temperature-controlled batches so every
              slice arrives delicate, fragrant, and balanced in sweetness.
            </p>
          </div>
        </div>
      </section>

      {/* Philosophy, Ingredients, Commitment */}
      <section className="bg-[#F7EFE8]/60 border-y border-[#EDE3DC] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-7 space-y-3">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#C98F94]">
                02. Our Philosophy
              </p>
              <h3 className="font-serif text-2xl font-medium text-[#292321]">
                Balanced Sweetness
              </h3>
              <p className="text-sm text-[#8A7770] leading-relaxed">
                We favour airy sponge textures, real fruit compotes, and smooth ganache or
                Swiss meringue buttercream over heavy, overly sweet frostings.
              </p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-7 space-y-3">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#C98F94]">
                03. Our Ingredients
              </p>
              <h3 className="font-serif text-2xl font-medium text-[#292321]">
                Thoughtful Pantry
              </h3>
              <p className="text-sm text-[#8A7770] leading-relaxed">
                Every batch is prepared with carefully selected cocoa, dairy cream, butter,
                and seasonal fruit—with eggless variations crafted to match the same tender
                crumb.
              </p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-7 space-y-3">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#C98F94]">
                04. Our Commitment
              </p>
              <h3 className="font-serif text-2xl font-medium text-[#292321]">
                Care from Oven to Door
              </h3>
              <p className="text-sm text-[#8A7770] leading-relaxed">
                From clean ribbon-tied boxes to scheduled delivery windows, we treat each cake
                as an heirloom gift prepared for someone you cherish.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Showcase & CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-serif text-3xl font-semibold text-[#633D3D]">
              Ready to Celebrate Something Sweet?
            </h2>
            <p className="text-base text-[#8A7770] leading-relaxed">
              Explore our signature ready-to-order collection or share an inspiration sketch
              for a custom creation.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/cakes"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
              >
                <span>Explore Our Cakes</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/custom-cake"
                className="px-6 py-3 border border-[#633D3D]/35 text-[#633D3D] text-sm font-medium rounded-lg hover:bg-[#F7EFE8] transition-colors"
              >
                Request Custom Cake
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-4 sm:gap-6">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={STOREFRONT_MEDIA.customTier.url}
                alt={STOREFRONT_MEDIA.customTier.alt}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={STOREFRONT_MEDIA.chocolateTruffle.url}
                alt={STOREFRONT_MEDIA.chocolateTruffle.alt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
