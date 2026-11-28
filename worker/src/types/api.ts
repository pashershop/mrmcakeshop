import { RoleScope } from './env.ts';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export interface AdminRecord {
  id: string;
  email: string;
  password_hash: string;
  password_salt: string;
  is_active: number;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface SessionRecord {
  id: string;
  admin_id: string;
  token_hash: string;
  csrf_token_hash: string;
  expires_at: string;
  created_at: string;
  last_activity_at: string;
}

export interface AuthenticatedAdminContext {
  adminId: string;
  email: string;
  role: Extract<RoleScope, 'SHOP_ADMIN'>;
  sessionId: string;
  csrfTokenHash: string;
  lastLoginAt: string | null;
}

export interface ShopSettingsRow {
  id: number;
  shop_name: string;
  tagline: string;
  logo_url: string;
  brand_description?: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  district: string;
  business_hours: string;
  opening_time?: string;
  closing_time?: string;
  closed_days?: string;
  payment_instructions?: string;
  delivery_settings_json: string;
  payment_settings_json: string;
  social_links_json: string;
  currency: string;
  default_language: string;
  created_at: string;
  updated_at: string;
}

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  thumbnail_url: string;
  gallery_json: string;
  base_price: number;
  original_price: number | null;
  is_featured: number;
  is_bestseller: number;
  is_available: number;
  preparation_time: string;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantRow {
  id: string;
  product_id: string;
  size: string;
  flavour: string;
  egg_type: string;
  additional_price: number;
  is_available: number;
  created_at: string;
  updated_at: string;
}

export interface BannerRow {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  button_text: string;
  button_link: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CouponRow {
  id: string;
  code: string;
  discount_type: 'Percentage' | 'Fixed BDT';
  discount_value: number;
  minimum_order: number;
  is_active: number;
  starts_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewRow {
  id: string;
  customer_name: string;
  product_id: string;
  product_name?: string;
  rating: number;
  review_text: string;
  is_approved: number;
  created_at: string;
  updated_at: string;
}

export interface ImageAssetRow {
  id: string;
  public_id: string;
  secure_url: string;
  folder: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  bytes: number;
  created_by_admin_id: string | null;
  created_at: string;
}
