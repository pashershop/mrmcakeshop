import { apiRequest } from './client';
import { ConfirmedImageAsset } from '../cloudinary';

export async function fetchAdminImages(folder?: string): Promise<ConfirmedImageAsset[]> {
  const qs = folder ? `?folder=${encodeURIComponent(folder)}` : '';
  const data = await apiRequest<{ assets: ConfirmedImageAsset[] }>(`/api/admin/images${qs}`);
  return data.assets;
}

export async function deleteAdminImageAsset(payload: {
  assetId?: string;
  secureUrl?: string;
}): Promise<{ deleted: boolean; assetId: string }> {
  return apiRequest<{ deleted: boolean; assetId: string }>('/api/admin/images/delete', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
