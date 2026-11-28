export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: {
    duration?: number;
    changes?: number;
    last_row_id?: number;
    served_by?: string;
  };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface Env {
  DB: D1Database;
  SESSION_SIGNING_SECRET: string;
  ADMIN_SETUP_SECRET: string;
  ALLOWED_ORIGIN: string;
  ENVIRONMENT: 'development' | 'production' | string;
  MAX_BODY_BYTES?: string;
  AUTH_RATE_LIMITER?: RateLimitBinding;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  CLOUDINARY_UPLOAD_PRESET?: string;
  CLOUDINARY_FOLDER_ROOT?: string;
}

export type RoleScope = 'PUBLIC' | 'SHOP_ADMIN' | 'INFRASTRUCTURE_OWNER';

export type Permission =
  | 'public:read_shop'
  | 'public:read_categories'
  | 'public:read_products'
  | 'public:read_banners'
  | 'admin:read_dashboard'
  | 'admin:manage_products'
  | 'admin:manage_categories'
  | 'admin:manage_images'
  | 'admin:manage_settings'
  | 'admin:manage_orders'
  | 'admin:manage_customers'
  | 'admin:manage_custom_requests'
  | 'admin:manage_coupons'
  | 'admin:manage_reviews'
  | 'admin:manage_banners';
