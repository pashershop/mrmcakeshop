import { STOREFRONT_MEDIA } from '@/src/config/brand';
import { ApiCategory } from '@/src/lib/api/categories';
import { ApiReview } from '@/src/lib/api/marketing';
import { ApiProduct } from '@/src/lib/api/products';
import { ApiShopSettings } from '@/src/lib/api/settings';
import { CakeSizeLabel, Category, EggOption, MediaAsset, Product, ProductSizeOption, Testimonial } from '@/src/types';

const SERVINGS_BY_SIZE: Record<string, string> = {
  '0.5 lb': '2–3 servings',
  '1 lb': '5–6 servings',
  '2 lb': '10–12 servings',
  '3 lb': '16–18 servings',
};

const KNOWN_SIZES: CakeSizeLabel[] = ['0.5 lb', '1 lb', '2 lb', '3 lb'];

function normalizeSizeLabel(size: string): CakeSizeLabel {
  const trimmed = size.trim() as CakeSizeLabel;
  if (KNOWN_SIZES.includes(trimmed)) return trimmed;
  return '1 lb';
}

export function mapApiProductToProduct(api: ApiProduct): Product {
  const rawUrls = [api.thumbnailUrl, ...(api.gallery ?? [])].filter(
    (u): u is string => typeof u === 'string' && u.trim().length > 0
  );
  const uniqueUrls = Array.from(new Set(rawUrls));

  const images: MediaAsset[] =
    uniqueUrls.length > 0
      ? uniqueUrls.map((url, idx) => ({
          url,
          alt: idx === 0 ? api.name : `${api.name} view ${idx + 1}`,
        }))
      : [STOREFRONT_MEDIA.heroStrawberry];

  const availableVariants = (api.variants ?? []).filter((v) => v.isAvailable !== false);

  // Build unique size options ordered cleanly
  const sizeMap = new Map<CakeSizeLabel, ProductSizeOption>();
  for (const variant of availableVariants) {
    const label = normalizeSizeLabel(variant.size);
    const price = Math.max(0, api.basePrice + (variant.additionalPrice || 0));
    const existing = sizeMap.get(label);
    if (!existing || price < existing.price) {
      sizeMap.set(label, {
        size: label,
        price,
        originalPrice:
          api.originalPrice !== null && api.originalPrice > api.basePrice
            ? api.originalPrice + (variant.additionalPrice || 0)
            : undefined,
        servings: SERVINGS_BY_SIZE[label] || 'Custom servings',
      });
    }
  }

  let sizes: ProductSizeOption[];
  if (sizeMap.size > 0) {
    sizes = Array.from(sizeMap.values()).sort(
      (a, b) => KNOWN_SIZES.indexOf(a.size) - KNOWN_SIZES.indexOf(b.size)
    );
  } else {
    sizes = [
      {
        size: '1 lb',
        price: api.basePrice,
        originalPrice:
          api.originalPrice !== null && api.originalPrice > api.basePrice
            ? api.originalPrice
            : undefined,
        servings: SERVINGS_BY_SIZE['1 lb'],
      },
    ];
  }

  const flavours = Array.from(
    new Set(
      availableVariants
        .map((v) => v.flavour.trim())
        .filter((f) => f.length > 0)
    )
  );
  if (flavours.length === 0) {
    flavours.push('Signature Flavour');
  }

  const eggOptions = Array.from(
    new Set(
      availableVariants
        .map((v) => v.eggType)
        .filter((e): e is EggOption => e === 'With Egg' || e === 'Eggless')
    )
  );
  if (eggOptions.length === 0) {
    eggOptions.push('With Egg', 'Eggless');
  }

  return {
    id: api.id,
    slug: api.slug,
    name: api.name,
    categorySlug: api.categorySlug || '',
    categoryName: api.categoryName || 'Artisanal Cakes',
    shortDescription: api.shortDescription || '',
    description: api.description || api.shortDescription || '',
    basePrice: api.basePrice,
    originalPrice: api.originalPrice ?? undefined,
    isBestseller: api.isBestseller,
    isFeatured: api.isFeatured,
    availabilityText: api.isAvailable === false ? 'Currently Unavailable' : 'Freshly Baked to Order',
    preparationTime: api.preparationTime || '24 hours advance notice',
    images,
    sizes,
    flavours,
    eggOptions,
    ingredientsNote: 'Crafted fresh in our Dhaka atelier using premium couverture and dairy cream.',
    storageNote: 'Keep refrigerated below 5°C. Bring to cool room temperature 20 minutes before slicing.',
    createdAt: api.createdAt || new Date().toISOString().slice(0, 10),
  };
}

export function mapApiCategoryToCategory(api: ApiCategory): Category {
  return {
    id: api.id,
    slug: api.slug,
    name: api.name,
    description: api.description || '',
    image: {
      url: api.imageUrl || STOREFRONT_MEDIA.vanillaRose.url,
      alt: api.name,
    },
    productCount: api.productCount ?? 0,
  };
}

export function mapApiReviewToTestimonial(api: ApiReview): Testimonial {
  return {
    id: api.id,
    customerFirstName: api.customerName,
    rating: api.rating,
    reviewText: api.reviewText,
    productName: api.productName || undefined,
    isDemo: false,
  };
}

export const DEFAULT_API_SHOP_SETTINGS: ApiShopSettings = {
  shop_name: 'Maison Cake',
  tagline: 'Every Cake Tells a Sweet Story.',
  logo_url: '',
  brand_description:
    'Handcrafted patisserie cakes baked to order with warmth, thoughtful ingredients, and refined presentation in Bangladesh.',
  phone: '+880 1XXX-XXXXXX',
  whatsapp_number: '+880 1XXX-XXXXXX',
  email: 'hello@maisoncake.example.com',
  address: 'Banani, Dhaka 1213, Bangladesh',
  district: 'Dhaka',
  business_hours: 'Daily · 10:00 AM – 9:00 PM',
  opening_time: '10:00',
  closing_time: '21:00',
  closed_days: 'None',
  payment_instructions:
    'For bKash or Nagad, send the total amount and enter your TrxID below for manual verification.',
  currency: 'BDT',
  default_language: 'en',
  delivery_settings: {
    standard_fee_bdt: 120,
    inside_delivery_charge_bdt: 120,
    outside_delivery_charge_bdt: 250,
    free_above_bdt: 3000,
    minimum_order_bdt: 500,
    delivery_areas: ['Banani', 'Gulshan', 'Dhanmondi', 'Uttara', 'Mirpur', 'Bashundhara'],
    accepting_orders: true,
  },
  payment_settings: {
    cash_on_delivery: true,
    bkash: true,
    nagad: true,
    bkash_number: '',
    nagad_number: '',
  },
  social_links: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    tiktok: '',
  },
};
