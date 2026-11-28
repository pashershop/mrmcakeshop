import { apiRequest } from './client';

export interface ApiProductVariant {
  id?: string;
  size: string;
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  additionalPrice: number;
  isAvailable: boolean;
}

export interface ApiProduct {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description?: string;
  categoryId: string;
  categoryName: string;
  categorySlug?: string;
  thumbnailUrl: string;
  gallery?: string[];
  basePrice: number;
  originalPrice: number | null;
  isFeatured: boolean;
  isBestseller: boolean;
  isAvailable?: boolean;
  preparationTime: string;
  createdAt: string;
  variants?: ApiProductVariant[];
}

export interface ProductUpsertPayload {
  name: string;
  slug?: string;
  category_id: string;
  base_price: number;
  original_price?: number | null;
  short_description?: string;
  description?: string;
  thumbnail_url?: string;
  gallery?: string[];
  is_featured?: boolean;
  is_bestseller?: boolean;
  is_available?: boolean;
  preparation_time?: string;
  variants?: Array<{
    id?: string;
    size: string;
    flavour: string;
    egg_type: 'With Egg' | 'Eggless';
    additional_price: number;
    is_available: boolean;
  }>;
}

export async function fetchPublicProducts(params?: {
  category?: string;
  search?: string;
  bestseller?: boolean;
  featured?: boolean;
  sort?: string;
}): Promise<ApiProduct[]> {
  const query = new URLSearchParams();
  if (params?.category && params.category !== 'all') {
    query.set('category', params.category);
  }
  if (params?.search) query.set('search', params.search);
  if (params?.bestseller) query.set('bestseller', '1');
  if (params?.featured) query.set('featured', '1');
  if (params?.sort) query.set('sort', params.sort);

  const qs = query.toString();
  const data = await apiRequest<{ products: ApiProduct[] }>(
    `/api/public/products${qs ? `?${qs}` : ''}`
  );
  return data.products;
}

export async function fetchPublicProductBySlug(slug: string): Promise<ApiProduct> {
  const data = await apiRequest<{ product: ApiProduct }>(
    `/api/public/products/${encodeURIComponent(slug)}`
  );
  return data.product;
}

export async function fetchAdminProducts(): Promise<ApiProduct[]> {
  const data = await apiRequest<{ products: ApiProduct[] }>('/api/admin/products');
  return data.products;
}

export async function fetchAdminProductById(id: string): Promise<ApiProduct> {
  const data = await apiRequest<{ product: ApiProduct }>(
    `/api/admin/products/${encodeURIComponent(id)}`
  );
  return data.product;
}

export async function createAdminProduct(payload: ProductUpsertPayload): Promise<ApiProduct> {
  const data = await apiRequest<{ product: ApiProduct }>('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.product;
}

export async function updateAdminProduct(
  id: string,
  payload: ProductUpsertPayload
): Promise<ApiProduct> {
  const data = await apiRequest<{ product: ApiProduct }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.product;
}

export async function deleteAdminProduct(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}
