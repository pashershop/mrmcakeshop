import { SeoHead } from '@/src/components/common/SeoHead';
import { BestsellersSection } from '@/src/components/homepage/BestsellersSection';
import { BrandStorySection } from '@/src/components/homepage/BrandStorySection';
import { CategoryShowcase } from '@/src/components/homepage/CategoryShowcase';
import { CustomCakeBanner } from '@/src/components/homepage/CustomCakeBanner';
import { HeroSection } from '@/src/components/homepage/HeroSection';
import { InstagramGallery } from '@/src/components/homepage/InstagramGallery';
import { NewsletterSection } from '@/src/components/homepage/NewsletterSection';
import { TestimonialsSection } from '@/src/components/homepage/TestimonialsSection';
import { TrustHighlights } from '@/src/components/homepage/TrustHighlights';
import { STOREFRONT_MEDIA } from '@/src/config/brand';
import { useStorefront } from '@/src/context/StorefrontContext';

export function HomePage() {
  const { shopSettings } = useStorefront();
  const siteOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';

  const bakerySchema = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: shopSettings.shop_name,
    description:
      shopSettings.brand_description ||
      'Handcrafted luxury patisserie cakes in Bangladesh made with fine ingredients and scheduled Dhaka delivery.',
    ...(siteOrigin ? { url: siteOrigin } : {}),
    telephone: shopSettings.phone,
    email: shopSettings.email,
    priceRange: '৳৳',
    servesCuisine: 'Patisserie & Custom Cakes',
    address: {
      '@type': 'PostalAddress',
      streetAddress: shopSettings.address,
      addressLocality: shopSettings.district || 'Dhaka',
      addressCountry: 'BD',
    },
    areaServed: {
      '@type': 'Country',
      name: 'Bangladesh',
    },
  };

  return (
    <>
      <SeoHead
        title={`${shopSettings.shop_name} — Luxury Patisserie | ${shopSettings.tagline}`}
        description={
          shopSettings.brand_description ||
          'Discover handcrafted luxury cakes in Bangladesh made with love, fine ingredients, and extraordinary attention to detail.'
        }
        canonicalPath="/"
        image={STOREFRONT_MEDIA.heroStrawberry.url}
        jsonLd={bakerySchema}
      />
      <HeroSection />
      <TrustHighlights />
      <CategoryShowcase />
      <BestsellersSection />
      <BrandStorySection />
      <CustomCakeBanner />
      <TestimonialsSection />
      <InstagramGallery />
      <NewsletterSection />
    </>
  );
}
