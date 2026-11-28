import { apiRequest } from './api/client';

export type CloudinaryCategory = 'products' | 'categories' | 'banners' | 'brand' | 'custom-requests';

export interface SignedUploadPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
  maxFileSizeBytes: number;
  uploadUrl: string;
}

export interface ConfirmedImageAsset {
  id: string;
  publicId: string;
  secureUrl: string;
  folder: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  createdAt: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

/**
 * Optimizes Cloudinary delivery URLs with automatic format & quality (`f_auto,q_auto,w_<width>`).
 * Passes non-Cloudinary URLs through untouched.
 */
export function optimizeCloudinaryUrl(url: string, width = 800): string {
  if (!url) return url;
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  const [prefix, rest] = url.split('/image/upload/');
  if (!rest) return url;
  if (rest.startsWith('f_auto') || rest.startsWith('q_auto') || rest.startsWith('w_')) {
    return url;
  }
  return `${prefix}/image/upload/f_auto,q_auto,w_${Math.round(width)}/${rest}`;
}

export function validateImageFileClient(file: File, maxBytes = 5 * 1024 * 1024): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    return 'Please select a valid JPG, PNG, WebP, or AVIF image.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > maxBytes) {
    return `Image size must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  }
  return null;
}

export async function uploadAdminImageToCloudinary(
  file: File,
  category: CloudinaryCategory,
  onProgress?: (percent: number) => void
): Promise<ConfirmedImageAsset> {
  const clientErr = validateImageFileClient(file);
  if (clientErr) {
    throw new Error(clientErr);
  }

  onProgress?.(5);
  const signed = await apiRequest<SignedUploadPayload>('/api/admin/images/sign', {
    method: 'POST',
    body: JSON.stringify({ category }),
  });

  if (file.size > signed.maxFileSizeBytes) {
    throw new Error(
      `File exceeds maximum size of ${Math.round(signed.maxFileSizeBytes / (1024 * 1024))} MB.`
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signed.apiKey);
  formData.append('timestamp', String(signed.timestamp));
  formData.append('signature', signed.signature);
  formData.append('folder', signed.folder);
  formData.append('allowed_formats', signed.allowedFormats);

  const cloudResponse = await new Promise<{
    public_id: string;
    secure_url: string;
    width: number;
    height: number;
    format: string;
    bytes: number;
    resource_type: string;
  }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', signed.uploadUrl);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(92, Math.max(10, Math.round((event.loaded / event.total) * 85) + 10));
        onProgress?.(pct);
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error('Invalid response received from Cloudinary.'));
        }
      } else {
        try {
          const errJson = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          reject(new Error(errJson.error?.message || 'Cloudinary upload failed.'));
        } catch {
          reject(new Error('Cloudinary upload failed.'));
        }
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading image.'));
    xhr.send(formData);
  });

  onProgress?.(96);
  const confirmed = await apiRequest<{ asset: ConfirmedImageAsset }>('/api/admin/images/confirm', {
    method: 'POST',
    body: JSON.stringify({
      public_id: cloudResponse.public_id,
      secure_url: cloudResponse.secure_url,
      folder: signed.folder,
      width: cloudResponse.width,
      height: cloudResponse.height,
      format: cloudResponse.format,
      bytes: cloudResponse.bytes,
      resource_type: cloudResponse.resource_type,
    }),
  });

  onProgress?.(100);
  return confirmed.asset;
}
