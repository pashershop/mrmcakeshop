import { STOREFRONT_MEDIA } from '@/src/config/brand';
import { Category } from '@/src/types';

export const CATEGORIES: Category[] = [
  {
    id: 'cat-birthday',
    slug: 'birthday-cakes',
    name: 'Birthday Cakes',
    description: 'Light, joyful celebration sponges layered with fresh cream and seasonal fruits.',
    image: STOREFRONT_MEDIA.heroStrawberry,
    productCount: 4,
  },
  {
    id: 'cat-chocolate',
    slug: 'chocolate-cakes',
    name: 'Chocolate Cakes',
    description: 'Deep, velvety Belgian dark chocolate ganache and tender cocoa sponge.',
    image: STOREFRONT_MEDIA.chocolateTruffle,
    productCount: 3,
  },
  {
    id: 'cat-bento',
    slug: 'bento-cakes',
    name: 'Bento Cakes',
    description: 'Petite handcrafted lunchbox cakes ideal for intimate gifting and personal moments.',
    image: STOREFRONT_MEDIA.koreanBento,
    productCount: 2,
  },
  {
    id: 'cat-wedding',
    slug: 'wedding-cakes',
    name: 'Wedding Cakes',
    description: 'Tiered botanical elegance tailored for receptions, engagements, and holud evenings.',
    image: STOREFRONT_MEDIA.customTier,
    productCount: 2,
  },
  {
    id: 'cat-custom',
    slug: 'custom-cakes',
    name: 'Custom Cakes',
    description: 'Bespoke silhouettes, colour palettes, and flavours designed around your vision.',
    image: STOREFRONT_MEDIA.vanillaRose,
    productCount: 3,
  },
  {
    id: 'cat-cupcakes',
    slug: 'cupcakes',
    name: 'Cupcakes',
    description: 'Delicately swirled buttercream cupcakes boxed for gatherings and thoughtful gifts.',
    image: STOREFRONT_MEDIA.artisanCraft,
    productCount: 2,
  },
];
