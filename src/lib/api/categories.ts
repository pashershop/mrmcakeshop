import { apiRequest } from './client';

export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive?: boolean;
  sortOrder: number;
  productCount?: number;
}

export interface CategoryUpsertPayload {
  name: string;
  slug?: string;
  description?: string;
  image_url?: string;
  is_active?: boolean;
  sort_order?: number;
}

export async function fetchPublicCategories(): Promise<ApiCategory[]> {
  const data = await apiRequest<{ categories: ApiCategory[] }>('/api/public/categories');
  return data.categories;
}

export async function fetchAdminCategories(): Promise<ApiCategory[]> {
  const data = await apiRequest<{ categories: ApiCategory[] }>('/api/admin/categories');
  return data.categories;
}

export async function createAdminCategory(payload: CategoryUpsertPayload): Promise<ApiCategory> {
  const data = await apiRequest<{ category: ApiCategory }>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.category;
}

export async function updateAdminCategory(
  id: string,
  payload: CategoryUpsertPayload
): Promise<ApiCategory> {
  const data = await apiRequest<{ category: ApiCategory }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.category;
}

export async function deleteAdminCategory(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}
