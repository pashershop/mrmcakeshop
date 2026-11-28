import { Instagram } from 'lucide-react';
import { SafeImage } from '@/src/components/common/SafeImage';
import { BRAND_CONFIG, STOREFRONT_MEDIA } from '@/src/config/brand';

const GALLERY_ITEMS = [
  { media: STOREFRONT_MEDIA.heroStrawberry, label: 'Strawberry Chantilly' },
  { media: STOREFRONT_MEDIA.chocolateTruffle, label: 'Dark Belgian Truffle' },
  { media: STOREFRONT_MEDIA.koreanBento, label: 'Petite Bento Series' },
  { media: STOREFRONT_MEDIA.vanillaRose, label: 'Rose & Pistachio' },
  { media: STOREFRONT_MEDIA.customTier, label: 'Pressed Floral Tiers' },
  { media: STOREFRONT_MEDIA.artisanCraft, label: 'Morning Pastry Bench' },
];

export function InstagramGallery() {
  return (
    <section className="py-16 sm:py-20 bg-[#FFF9F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
              {BRAND_CONFIG.social.instagramHandle}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D] tracking-tight">
              A Little Sweet Inspiration
            </h2>
          </div>
          <a
            href={BRAND_CONFIG.social.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors whitespace-nowrap shrink-0"
          >
            <Instagram className="w-4 h-4" />
            <span>Follow on Instagram</span>
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {GALLERY_ITEMS.map((item, idx) => (
            <a
              key={idx}
              href={BRAND_CONFIG.social.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="group relative aspect-square rounded-xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]"
            >
              <SafeImage
                src={item.media.url}
                alt={item.media.alt}
                fallbackTitle={item.label}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#292321]/0 group-hover:bg-[#292321]/35 transition-colors flex items-end p-3">
                <span className="text-xs font-medium text-[#FFF9F3] opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.label}
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
