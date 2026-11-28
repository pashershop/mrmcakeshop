import { MediaAsset, ShopSettings } from '@/src/types';

/**
 * Centralized Brand & Shop Defaults.
 * Used as baseline defaults before live shop settings load from the API.
 */
export const BRAND_CONFIG = {
  name: 'Maison Cake',
  shortMark: 'MC',
  tagline: 'Every Cake Tells a Sweet Story.',
  bengaliSubtitle: 'আপনার প্রতিটি বিশেষ মুহূর্তকে করে তুলুন আরও মিষ্টি।',
  announcementText: 'Handcrafted with Love · Fresh Cakes Made for Your Special Moments',
  currency: {
    code: 'BDT',
    symbol: '৳',
  },
  location: 'Dhaka, Bangladesh',
  contact: {
    phonePlaceholder: '+880 1700-000000',
    whatsappPlaceholder: '+880 1700-000000',
    emailPlaceholder: 'hello@maisoncake.example.com',
    addressPlaceholder: 'House 18, Road 11, Banani, Dhaka 1213',
    businessHours: 'Daily · 10:00 AM – 9:00 PM',
  },
  social: {
    instagramHandle: '@maisoncake.bd',
    instagramUrl: 'https://instagram.com',
    facebookUrl: 'https://facebook.com',
  },
  delivery: {
    standardDhakaFee: 120,
    freeDeliveryAbove: 3000,
    timeSlots: [
      '11:00 AM – 2:00 PM',
      '2:00 PM – 5:00 PM',
      '5:00 PM – 8:00 PM',
    ],
    districts: [
      'Dhaka',
      'Gazipur',
      'Narayanganj',
      'Chattogram',
      'Sylhet',
      'Rajshahi',
      'Khulna',
    ],
  },
  paymentMethods: [
    {
      id: 'Cash on Delivery' as const,
      label: 'Cash on Delivery',
      description: 'Pay in cash when your handcrafted cake arrives at your doorstep.',
    },
    {
      id: 'bKash' as const,
      label: 'bKash',
      description: 'Send payment to our bKash merchant/personal number and enter your TrxID for manual verification.',
    },
    {
      id: 'Nagad' as const,
      label: 'Nagad',
      description: 'Send payment to our Nagad number and enter your TrxID for manual verification.',
    },
  ],
  copyright: `© ${new Date().getFullYear()} Maison Cake. All rights reserved.`,
};

export const STOREFRONT_MEDIA: Record<string, MediaAsset> = {
  heroStrawberry: {
    url: '/src/assets/images/hero_strawberry_cake_1795869957479.jpg',
    alt: 'Handcrafted strawberry chantilly layer cake on a ceramic pedestal in warm morning light',
  },
  chocolateTruffle: {
    url: '/src/assets/images/chocolate_truffle_cake_1795869958568.jpg',
    alt: 'Dark Belgian chocolate ganache truffle layer cake with hand-curled chocolate shavings',
  },
  vanillaRose: {
    url: '/src/assets/images/vanilla_rose_cake_1795869958504.jpg',
    alt: 'Tall vanilla bean buttercream cake garnished with blush rose petals and pistachio crumbs',
  },
  koreanBento: {
    url: '/src/assets/images/korean_bento_cake_1795869959151.jpg',
    alt: 'Minimalist Korean bento cake with soft floral buttercream piping inside a cream patisserie box',
  },
  customTier: {
    url: '/src/assets/images/custom_tier_cake_1795869960144.jpg',
    alt: 'Two-tier ivory celebration cake decorated with pressed dried florals on a marble stand',
  },
  artisanCraft: {
    url: '/src/assets/images/artisan_patisserie_craft_1795869961321.jpg',
    alt: 'Freshly frosted berry cupcakes and artisanal sponge cakes on a warm marble patisserie counter',
  },
};

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopName: BRAND_CONFIG.name,
  tagline: BRAND_CONFIG.tagline,
  phone: BRAND_CONFIG.contact.phonePlaceholder,
  whatsapp: BRAND_CONFIG.contact.whatsappPlaceholder,
  email: BRAND_CONFIG.contact.emailPlaceholder,
  address: BRAND_CONFIG.contact.addressPlaceholder,
  businessHours: BRAND_CONFIG.contact.businessHours,
  standardDeliveryCharge: BRAND_CONFIG.delivery.standardDhakaFee,
  freeDeliveryThreshold: BRAND_CONFIG.delivery.freeDeliveryAbove,
  acceptingOrders: true,
};
