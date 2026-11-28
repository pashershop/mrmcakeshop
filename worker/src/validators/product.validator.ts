import { badRequest } from '../utils/errors.ts';

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description: string;
  image_url: string;
  is_active: number;
  sort_order: number;
}

export interface ProductVariantInput {
  id?: string;
  size: string;
  flavour: string;
  egg_type: 'With Egg' | 'Eggless';
  additional_price_minor: number;
  is_available: number;
}

export interface CreateProductInput {
  name: string;
  slug: string;
  short_description: string;
  description: string;
  category_id: string;
  thumbnail_url: string;
  gallery_json: string;
  base_price_minor: number;
  original_price_minor: number | null;
  is_featured: number;
  is_bestseller: number;
  is_available: number;
  preparation_time: string;
  variants: ProductVariantInput[];
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function validateOptionalSafeUrl(value: unknown, field: string): string {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') {
    throw badRequest(`${field} must be a string`, 'VALIDATION_ERROR');
  }
  const trimmed = value.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    throw badRequest(`${field} contains an unsafe URL scheme`, 'VALIDATION_ERROR');
  }
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw badRequest(`${field} must use http or https`, 'VALIDATION_ERROR');
    }
    return trimmed;
  } catch {
    throw badRequest(`${field} must be a valid URL or relative path`, 'VALIDATION_ERROR');
  }
}

export function validateTrustedImageUrl(
  value: unknown,
  field: string,
  cloudinaryCloudName?: string
): string {
  const validated = validateOptionalSafeUrl(value, field);
  if (!validated) return '';
  if (validated.startsWith('/src/assets/') || validated.startsWith('/assets/')) {
    return validated;
  }
  if (validated.startsWith('/')) {
    throw badRequest(`${field} path is not an allowed media directory`, 'VALIDATION_ERROR');
  }
  let parsed: URL;
  try {
    parsed = new URL(validated);
  } catch {
    throw badRequest(`${field} must be a valid URL`, 'VALIDATION_ERROR');
  }
  if (parsed.protocol !== 'https:') {
    throw badRequest(`${field} must use HTTPS`, 'VALIDATION_ERROR');
  }
  const cloud = (cloudinaryCloudName || '').trim();
  if (cloud) {
    const expectedPrefix = `https://res.cloudinary.com/${cloud}/`;
    if (!validated.startsWith(expectedPrefix)) {
      throw badRequest(
        `${field} must be hosted in the shop media library`,
        'INVALID_MEDIA_HOST'
      );
    }
  }
  return validated;
}

export function validateCreateCategoryBody(body: unknown): CreateCategoryInput {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid category payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;
  if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 80) {
    throw badRequest('Category name must be 2–80 characters', 'VALIDATION_ERROR');
  }
  const name = data.name.trim();
  const slug = sanitizeSlug(typeof data.slug === 'string' && data.slug.trim() ? data.slug : name);
  if (!SLUG_REGEX.test(slug)) {
    throw badRequest('Invalid category slug', 'VALIDATION_ERROR');
  }

  return {
    name,
    slug,
    description: typeof data.description === 'string' ? data.description.trim().slice(0, 500) : '',
    image_url: validateOptionalSafeUrl(data.image_url, 'image_url'),
    is_active: data.is_active === false || data.is_active === 0 ? 0 : 1,
    sort_order:
      typeof data.sort_order === 'number' && Number.isInteger(data.sort_order)
        ? Math.max(-1000, Math.min(10000, data.sort_order))
        : 0,
  };
}

function validateVariants(rawVariants: unknown): ProductVariantInput[] {
  if (rawVariants === undefined || rawVariants === null) return [];
  if (!Array.isArray(rawVariants)) {
    throw badRequest('variants must be an array', 'VALIDATION_ERROR');
  }
  if (rawVariants.length > 40) {
    throw badRequest('A product can have at most 40 variants', 'VALIDATION_ERROR');
  }

  return rawVariants.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw badRequest(`Variant #${idx + 1} must be an object`, 'VALIDATION_ERROR');
    }
    const v = item as Record<string, unknown>;
    const size = typeof v.size === 'string' ? v.size.trim().slice(0, 40) : '';
    const flavour = typeof v.flavour === 'string' ? v.flavour.trim().slice(0, 80) : '';
    if (!size || !flavour) {
      throw badRequest(`Variant #${idx + 1} requires both size and flavour`, 'VALIDATION_ERROR');
    }
    const eggType = v.egg_type === 'Eggless' ? 'Eggless' : v.egg_type === 'With Egg' ? 'With Egg' : null;
    if (!eggType) {
      throw badRequest(`Variant #${idx + 1} egg_type must be "With Egg" or "Eggless"`, 'VALIDATION_ERROR');
    }
    const additionalBdt = Number(v.additional_price ?? 0);
    if (!Number.isFinite(additionalBdt) || additionalBdt < -100_000 || additionalBdt > 500_000) {
      throw badRequest(`Variant #${idx + 1} additional_price is invalid`, 'VALIDATION_ERROR');
    }

    return {
      id: typeof v.id === 'string' && v.id.trim() ? v.id.trim() : undefined,
      size,
      flavour,
      egg_type: eggType,
      additional_price_minor: Math.round(additionalBdt * 100),
      is_available: v.is_available === false || v.is_available === 0 ? 0 : 1,
    };
  });
}

export function validateCreateProductBody(body: unknown): CreateProductInput {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid product payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;

  if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 120) {
    throw badRequest('Product name must be 2–120 characters', 'VALIDATION_ERROR');
  }
  if (typeof data.category_id !== 'string' || !data.category_id.trim()) {
    throw badRequest('category_id is required', 'VALIDATION_ERROR');
  }

  const basePriceBdt = Number(data.base_price);
  if (!Number.isFinite(basePriceBdt) || basePriceBdt < 0 || basePriceBdt > 1_000_000) {
    throw badRequest('Valid non-negative base_price is required', 'VALIDATION_ERROR');
  }
  const base_price_minor = Math.round(basePriceBdt * 100);

  let original_price_minor: number | null = null;
  if (data.original_price !== undefined && data.original_price !== null && data.original_price !== '') {
    const orig = Number(data.original_price);
    if (!Number.isFinite(orig) || orig < 0 || orig > 1_000_000) {
      throw badRequest('original_price must be a valid non-negative number', 'VALIDATION_ERROR');
    }
    original_price_minor = Math.round(orig * 100);
  }

  const name = data.name.trim();
  const slug = sanitizeSlug(typeof data.slug === 'string' && data.slug.trim() ? data.slug : name);
  if (!SLUG_REGEX.test(slug)) {
    throw badRequest('Invalid product slug', 'VALIDATION_ERROR');
  }

  const galleryArray = Array.isArray(data.gallery)
    ? data.gallery
        .slice(0, 8)
        .map((url) => validateOptionalSafeUrl(url, 'gallery item'))
        .filter(Boolean)
    : [];

  return {
    name,
    slug,
    short_description:
      typeof data.short_description === 'string'
        ? data.short_description.trim().slice(0, 300)
        : '',
    description:
      typeof data.description === 'string'
        ? data.description.trim().slice(0, 4000)
        : '',
    category_id: data.category_id.trim(),
    thumbnail_url: validateOptionalSafeUrl(data.thumbnail_url, 'thumbnail_url'),
    gallery_json: JSON.stringify(galleryArray),
    base_price_minor,
    original_price_minor,
    is_featured: data.is_featured ? 1 : 0,
    is_bestseller: data.is_bestseller ? 1 : 0,
    is_available: data.is_available === false || data.is_available === 0 ? 0 : 1,
    preparation_time:
      typeof data.preparation_time === 'string' && data.preparation_time.trim()
        ? data.preparation_time.trim().slice(0, 100)
        : '24 hours advance notice',
    variants: validateVariants(data.variants),
  };
}
