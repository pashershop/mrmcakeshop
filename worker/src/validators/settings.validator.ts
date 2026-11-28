import { badRequest } from '../utils/errors.ts';
import { validateOptionalSafeUrl } from './product.validator.ts';

export interface UpdateShopSettingsInput {
  shop_name: string;
  tagline: string;
  logo_url: string;
  brand_description: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  district: string;
  business_hours: string;
  opening_time: string;
  closing_time: string;
  closed_days: string;
  payment_instructions: string;
  delivery_settings_json: string;
  payment_settings_json: string;
  social_links_json: string;
  default_language: 'en' | 'bn';
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireCleanString(val: unknown, label: string, maxLen: number): string {
  if (typeof val !== 'string' || !val.trim()) {
    throw badRequest(`${label} is required`, 'VALIDATION_ERROR');
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    throw badRequest(`${label} cannot exceed ${maxLen} characters`, 'VALIDATION_ERROR');
  }
  return trimmed;
}

function optionalCleanString(val: unknown, label: string, maxLen: number): string {
  if (val === undefined || val === null) return '';
  if (typeof val !== 'string') {
    throw badRequest(`${label} must be text`, 'VALIDATION_ERROR');
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    throw badRequest(`${label} cannot exceed ${maxLen} characters`, 'VALIDATION_ERROR');
  }
  return trimmed;
}

export function validateUpdateShopSettingsBody(body: unknown): UpdateShopSettingsInput {
  if (!body || typeof body !== 'object') {
    throw badRequest('Invalid settings payload', 'VALIDATION_ERROR');
  }
  const data = body as Record<string, unknown>;

  const shop_name = requireCleanString(data.shop_name, 'Shop name', 100);
  const tagline = requireCleanString(data.tagline, 'Tagline', 200);
  const logo_url = validateOptionalSafeUrl(data.logo_url, 'Logo URL');
  const brand_description = optionalCleanString(
    data.brand_description,
    'Brand description',
    1200
  );
  const phone = optionalCleanString(data.phone, 'Phone', 40);
  const whatsapp_number = optionalCleanString(data.whatsapp_number, 'WhatsApp number', 40);
  const email = optionalCleanString(data.email, 'Email', 254);
  if (email && !EMAIL_REGEX.test(email)) {
    throw badRequest('Shop email must be a valid email address', 'VALIDATION_ERROR');
  }
  const address = optionalCleanString(data.address, 'Address', 300);
  const district = optionalCleanString(data.district, 'District', 80) || 'Dhaka';
  const business_hours = optionalCleanString(data.business_hours, 'Business hours', 120);
  const opening_time = optionalCleanString(data.opening_time, 'Opening time', 20) || '10:00';
  const closing_time = optionalCleanString(data.closing_time, 'Closing time', 20) || '21:00';
  const closed_days = optionalCleanString(data.closed_days, 'Closed days', 120) || 'None';
  const payment_instructions = optionalCleanString(
    data.payment_instructions,
    'Payment instructions',
    1000
  );

  // Validate delivery settings with integer minor units
  const deliveryRaw = (data.delivery_settings && typeof data.delivery_settings === 'object'
    ? data.delivery_settings
    : {}) as Record<string, unknown>;
  const standardFeeBdt = Number(deliveryRaw.standard_fee_bdt ?? 120);
  const insideFeeBdt = Number(deliveryRaw.inside_delivery_charge_bdt ?? standardFeeBdt);
  const outsideFeeBdt = Number(deliveryRaw.outside_delivery_charge_bdt ?? Math.max(standardFeeBdt, 250));
  const freeAboveBdt = Number(deliveryRaw.free_above_bdt ?? 3000);
  const minOrderBdt = Number(deliveryRaw.minimum_order_bdt ?? 0);

  if (
    !Number.isFinite(standardFeeBdt) ||
    standardFeeBdt < 0 ||
    standardFeeBdt > 50_000 ||
    !Number.isFinite(insideFeeBdt) ||
    insideFeeBdt < 0 ||
    insideFeeBdt > 50_000 ||
    !Number.isFinite(outsideFeeBdt) ||
    outsideFeeBdt < 0 ||
    outsideFeeBdt > 50_000 ||
    !Number.isFinite(freeAboveBdt) ||
    freeAboveBdt < 0 ||
    freeAboveBdt > 500_000 ||
    !Number.isFinite(minOrderBdt) ||
    minOrderBdt < 0 ||
    minOrderBdt > 500_000
  ) {
    throw badRequest('Delivery fee settings must be valid non-negative amounts', 'VALIDATION_ERROR');
  }

  const deliveryAreas = Array.isArray(deliveryRaw.delivery_areas)
    ? deliveryRaw.delivery_areas
        .filter((a): a is string => typeof a === 'string' && Boolean(a.trim()))
        .map((a) => a.trim().slice(0, 60))
        .slice(0, 50)
    : ['Banani', 'Gulshan', 'Dhanmondi', 'Uttara', 'Mirpur', 'Bashundhara'];

  const delivery_settings_json = JSON.stringify({
    standard_fee_minor: Math.round(standardFeeBdt * 100),
    inside_fee_minor: Math.round(insideFeeBdt * 100),
    outside_fee_minor: Math.round(outsideFeeBdt * 100),
    free_above_minor: Math.round(freeAboveBdt * 100),
    minimum_order_minor: Math.round(minOrderBdt * 100),
    delivery_areas: deliveryAreas,
    accepting_orders: deliveryRaw.accepting_orders !== false,
  });

  const paymentRaw = (data.payment_settings && typeof data.payment_settings === 'object'
    ? data.payment_settings
    : {}) as Record<string, unknown>;
  const payment_settings_json = JSON.stringify({
    cash_on_delivery: paymentRaw.cash_on_delivery !== false,
    bkash: Boolean(paymentRaw.bkash),
    nagad: Boolean(paymentRaw.nagad),
    bkash_number: optionalCleanString(paymentRaw.bkash_number, 'bKash number', 30),
    nagad_number: optionalCleanString(paymentRaw.nagad_number, 'Nagad number', 30),
  });

  const socialRaw = (data.social_links && typeof data.social_links === 'object'
    ? data.social_links
    : {}) as Record<string, unknown>;
  const social_links_json = JSON.stringify({
    instagram: validateOptionalSafeUrl(socialRaw.instagram, 'Instagram URL'),
    facebook: validateOptionalSafeUrl(socialRaw.facebook, 'Facebook URL'),
    tiktok: validateOptionalSafeUrl(socialRaw.tiktok, 'TikTok URL'),
  });

  const default_language = data.default_language === 'bn' ? 'bn' : 'en';

  return {
    shop_name,
    tagline,
    logo_url,
    brand_description,
    phone,
    whatsapp_number,
    email,
    address,
    district,
    business_hours,
    opening_time,
    closing_time,
    closed_days,
    payment_instructions,
    delivery_settings_json,
    payment_settings_json,
    social_links_json,
    default_language,
  };
}
