import { apiRequest } from './client';

export interface ApiCustomRequest {
  id: string;
  customerName: string;
  phone: string;
  cakeType: string;
  cakeSize: string;
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  deliveryDate: string;
  deliveryAddress: string;
  referenceImageUrl: string;
  specialInstructions: string;
  status: 'New' | 'Reviewing' | 'Quoted' | 'Accepted' | 'Rejected' | 'Completed';
  createdAt: string;
  updatedAt: string;
  notes: Array<{ id: string; note: string; createdAt: string }>;
}

export interface ApiCoupon {
  id: string;
  code: string;
  discountType: 'Percentage' | 'Fixed BDT';
  discountValue: number;
  minimumOrderBdt: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  createdAt?: string;
}

export interface ApiReview {
  id: string;
  customerName: string;
  productId: string;
  productName: string;
  rating: number;
  reviewText: string;
  isApproved?: boolean;
  status?: 'Published' | 'Pending';
  createdAt: string;
}

export interface ApiBanner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  isActive?: boolean;
  sortOrder: number;
}

export async function fetchPublicBanners(): Promise<ApiBanner[]> {
  const data = await apiRequest<{ banners: ApiBanner[] }>('/api/public/banners');
  return data.banners;
}

export async function fetchPublicReviews(): Promise<ApiReview[]> {
  const data = await apiRequest<{ reviews: ApiReview[] }>('/api/public/reviews');
  return data.reviews;
}

export async function uploadPublicCustomRequestImage(file: File): Promise<{
  secureUrl: string;
  publicId: string;
}> {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${apiBase}/api/public/custom-requests/upload`, {
    method: 'POST',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    body: formData,
  });
  const json = (await res.json()) as {
    success: boolean;
    data?: { secureUrl: string; publicId: string };
    error?: { message?: string };
  };
  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.error?.message || 'Unable to upload reference image');
  }
  return json.data;
}

export async function subscribePublicNewsletter(email: string): Promise<{
  subscribed: boolean;
  email: string;
}> {
  return apiRequest<{ subscribed: boolean; email: string }>('/api/public/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function submitPublicContactMessage(payload: {
  name: string;
  email?: string;
  phone?: string;
  message: string;
}): Promise<{ id: string; received: boolean }> {
  return apiRequest<{ id: string; received: boolean }>('/api/public/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createPublicCustomRequest(payload: {
  customer_name: string;
  phone: string;
  cake_type: string;
  cake_size: string;
  flavour: string;
  egg_type: 'With Egg' | 'Eggless';
  delivery_date: string;
  delivery_address: string;
  reference_image_url?: string;
  special_instructions?: string;
}) {
  const data = await apiRequest<{
    request: { id: string; status: string; customerName: string; deliveryDate: string };
  }>('/api/public/custom-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.request;
}

export async function fetchAdminCustomRequests(status?: string): Promise<ApiCustomRequest[]> {
  const qs = status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : '';
  const data = await apiRequest<{ requests: ApiCustomRequest[] }>(
    `/api/admin/custom-requests${qs}`
  );
  return data.requests;
}

export async function updateAdminCustomRequest(
  id: string,
  payload: { status?: ApiCustomRequest['status']; note?: string }
): Promise<ApiCustomRequest> {
  const data = await apiRequest<{ request: ApiCustomRequest }>(
    `/api/admin/custom-requests/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return data.request;
}

export async function fetchAdminCoupons(): Promise<ApiCoupon[]> {
  const data = await apiRequest<{ coupons: ApiCoupon[] }>('/api/admin/coupons');
  return data.coupons;
}

export async function createAdminCoupon(payload: {
  code: string;
  discount_type: 'Percentage' | 'Fixed BDT';
  discount_value: number;
  minimum_order: number;
  is_active: boolean;
  starts_at?: string | null;
  expires_at?: string | null;
}): Promise<ApiCoupon> {
  const data = await apiRequest<{ coupon: ApiCoupon }>('/api/admin/coupons', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.coupon;
}

export async function updateAdminCoupon(
  id: string,
  payload: {
    code: string;
    discount_type: 'Percentage' | 'Fixed BDT';
    discount_value: number;
    minimum_order: number;
    is_active: boolean;
    starts_at?: string | null;
    expires_at?: string | null;
  }
): Promise<ApiCoupon> {
  const data = await apiRequest<{ coupon: ApiCoupon }>(
    `/api/admin/coupons/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.coupon;
}

export async function deleteAdminCoupon(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/admin/coupons/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}

export async function fetchAdminReviews(): Promise<ApiReview[]> {
  const data = await apiRequest<{ reviews: ApiReview[] }>('/api/admin/reviews');
  return data.reviews;
}

export async function updateAdminReview(
  id: string,
  payload: { is_approved: boolean }
): Promise<{ id: string; isApproved: boolean }> {
  const data = await apiRequest<{ review: { id: string; isApproved: boolean } }>(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return data.review;
}

export async function deleteAdminReview(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}

export async function fetchAdminBanners(): Promise<ApiBanner[]> {
  const data = await apiRequest<{ banners: ApiBanner[] }>('/api/admin/banners');
  return data.banners;
}

export async function createAdminBanner(payload: {
  title: string;
  subtitle?: string;
  image_url?: string;
  button_text?: string;
  button_link?: string;
  is_active?: boolean;
  sort_order?: number;
}): Promise<ApiBanner> {
  const data = await apiRequest<{ banner: ApiBanner }>('/api/admin/banners', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.banner;
}

export async function updateAdminBanner(
  id: string,
  payload: {
    title: string;
    subtitle?: string;
    image_url?: string;
    button_text?: string;
    button_link?: string;
    is_active?: boolean;
    sort_order?: number;
  }
): Promise<ApiBanner> {
  const data = await apiRequest<{ banner: ApiBanner }>(
    `/api/admin/banners/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.banner;
}

export async function deleteAdminBanner(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/admin/banners/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}
