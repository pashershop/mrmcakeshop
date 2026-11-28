import { ImageAssetRow } from '../types/api.ts';
import { Env } from '../types/env.ts';
import { generateId, sha1Hex } from '../utils/crypto.ts';
import { AppError, badRequest, conflict, notFound } from '../utils/errors.ts';
import {
  validateImageConfirmBody,
  validateImageSignBody,
} from '../validators/operations.validator.ts';
import { AuditService } from './audit.service.ts';

const MAX_PUBLIC_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_ADMIN_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageTypeFromBytes(bytes: Uint8Array): 'jpeg' | 'png' | 'webp' | 'avif' | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp';
  }
  // AVIF: ....ftypavif
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70 &&
    bytes[8] === 0x61 &&
    bytes[9] === 0x76 &&
    bytes[10] === 0x69 &&
    bytes[11] === 0x66
  ) {
    return 'avif';
  }
  return null;
}

export class CloudinaryService {
  constructor(
    private readonly env: Env,
    private readonly audit: AuditService
  ) {}

  private ensureConfigured(): {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
    folderRoot: string;
  } {
    const cloudName = this.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = this.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = this.env.CLOUDINARY_API_SECRET?.trim();
    const folderRoot = (this.env.CLOUDINARY_FOLDER_ROOT || 'maison-cake').trim().replace(/^\/+|\/+$/g, '');

    if (!cloudName || !apiKey || !apiSecret) {
      throw new AppError(
        503,
        'CLOUDINARY_NOT_CONFIGURED',
        'Image upload service is not configured yet. Please ask the infrastructure administrator to configure Cloudinary.'
      );
    }

    return { cloudName, apiKey, apiSecret, folderRoot };
  }

  /**
   * Generates a short-lived signed upload payload for direct browser upload.
   * Never exposes CLOUDINARY_API_SECRET.
   */
  async signUpload(body: unknown) {
    const { category } = validateImageSignBody(body);
    const { cloudName, apiKey, apiSecret, folderRoot } = this.ensureConfigured();

    const folder = `${folderRoot}/${category}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const allowedFormats = 'jpg,jpeg,png,webp,avif';

    // Cloudinary signature string: alphabetically sorted params joined with '&' + apiSecret
    const paramsToSign = `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}`;
    const signature = await sha1Hex(`${paramsToSign}${apiSecret}`);

    return {
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      allowedFormats,
      maxFileSizeBytes: MAX_ADMIN_UPLOAD_BYTES,
      uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    };
  }

  /**
   * Confirms a completed Cloudinary upload and persists its metadata into D1 `image_assets`.
   */
  async confirmUpload(adminId: string, body: unknown) {
    const input = validateImageConfirmBody(body);
    const { cloudName, folderRoot } = this.ensureConfigured();

    const expectedUrlPrefix = `https://res.cloudinary.com/${cloudName}/`;
    if (!input.secure_url.startsWith(expectedUrlPrefix)) {
      throw badRequest('Uploaded image URL does not match configured shop media host', 'INVALID_MEDIA_HOST');
    }

    if (!input.public_id.startsWith(`${folderRoot}/`) || !input.folder.startsWith(`${folderRoot}/`)) {
      throw badRequest('Image must belong to the shop media folder', 'INVALID_MEDIA_FOLDER');
    }

    const id = generateId();
    await this.env.DB.prepare(
      `INSERT INTO image_assets (
         id, public_id, secure_url, folder, width, height, format, resource_type, bytes, created_by_admin_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(public_id) DO UPDATE SET
         secure_url = excluded.secure_url,
         folder = excluded.folder,
         width = excluded.width,
         height = excluded.height,
         format = excluded.format,
         bytes = excluded.bytes`
    )
      .bind(
        id,
        input.public_id,
        input.secure_url,
        input.folder,
        input.width,
        input.height,
        input.format,
        input.resource_type,
        input.bytes,
        adminId
      )
      .run();

    const saved = await this.env.DB.prepare(
      `SELECT id, public_id, secure_url, folder, width, height, format, resource_type, bytes, created_by_admin_id, created_at
       FROM image_assets WHERE public_id = ? LIMIT 1`
    )
      .bind(input.public_id)
      .first<ImageAssetRow>();

    await this.audit.log({
      adminId,
      actionType: 'IMAGE_UPLOADED',
      resourceType: 'image_asset',
      resourceId: saved?.id || id,
      metadata: { publicId: input.public_id, folder: input.folder, bytes: input.bytes },
    });

    return {
      id: saved?.id || id,
      publicId: input.public_id,
      secureUrl: input.secure_url,
      folder: input.folder,
      width: input.width,
      height: input.height,
      format: input.format,
      bytes: input.bytes,
      createdAt: saved?.created_at || new Date().toISOString(),
    };
  }

  async listAssets(folder?: string) {
    const res = folder
      ? await this.env.DB.prepare(
          `SELECT id, public_id, secure_url, folder, width, height, format, resource_type, bytes, created_at
           FROM image_assets WHERE folder = ? ORDER BY created_at DESC LIMIT 100`
        )
          .bind(folder)
          .all<ImageAssetRow>()
      : await this.env.DB.prepare(
          `SELECT id, public_id, secure_url, folder, width, height, format, resource_type, bytes, created_at
           FROM image_assets ORDER BY created_at DESC LIMIT 100`
        ).all<ImageAssetRow>();

    return res.results.map((r) => ({
      id: r.id,
      publicId: r.public_id,
      secureUrl: r.secure_url,
      folder: r.folder,
      width: r.width,
      height: r.height,
      format: r.format,
      bytes: r.bytes,
      createdAt: r.created_at,
    }));
  }

  /**
   * Deletes an image safely: verifies asset exists in D1, verifies zero active references
   * across products/categories/banners/shop_settings, calls Cloudinary destroy API server-side,
   * removes D1 record, and records audit log.
   */
  async deleteImage(adminId: string, body: unknown) {
    if (!body || typeof body !== 'object') {
      throw badRequest('Invalid delete request', 'VALIDATION_ERROR');
    }
    const data = body as Record<string, unknown>;
    const assetId = typeof data.assetId === 'string' ? data.assetId.trim() : '';
    const secureUrlInput = typeof data.secureUrl === 'string' ? data.secureUrl.trim() : '';

    if (!assetId && !secureUrlInput) {
      throw badRequest('assetId or secureUrl is required', 'VALIDATION_ERROR');
    }

    const asset = assetId
      ? await this.env.DB.prepare(
          'SELECT id, public_id, secure_url, folder FROM image_assets WHERE id = ? LIMIT 1'
        )
          .bind(assetId)
          .first<ImageAssetRow>()
      : await this.env.DB.prepare(
          'SELECT id, public_id, secure_url, folder FROM image_assets WHERE secure_url = ? LIMIT 1'
        )
          .bind(secureUrlInput)
          .first<ImageAssetRow>();

    if (!asset) {
      throw notFound('Image asset not found in shop media registry', 'ASSET_NOT_FOUND');
    }

    // Check active references before deleting (escape LIKE wildcards safely)
    const escapedUrl = asset.secure_url.replace(/[\\%_]/g, '\\$&');
    const likePattern = `%${escapedUrl}%`;
    const [prodRef, catRef, bannerRef, shopRef] = await Promise.all([
      this.env.DB.prepare(
        `SELECT COUNT(*) as total FROM products WHERE thumbnail_url = ? OR gallery_json LIKE ? ESCAPE '\\'`
      )
        .bind(asset.secure_url, likePattern)
        .first<{ total: number }>(),
      this.env.DB.prepare(`SELECT COUNT(*) as total FROM categories WHERE image_url = ?`)
        .bind(asset.secure_url)
        .first<{ total: number }>(),
      this.env.DB.prepare(`SELECT COUNT(*) as total FROM banners WHERE image_url = ?`)
        .bind(asset.secure_url)
        .first<{ total: number }>(),
      this.env.DB.prepare(`SELECT COUNT(*) as total FROM shop_settings WHERE logo_url = ?`)
        .bind(asset.secure_url)
        .first<{ total: number }>(),
    ]);

    const totalRefs =
      Number(prodRef?.total ?? 0) +
      Number(catRef?.total ?? 0) +
      Number(bannerRef?.total ?? 0) +
      Number(shopRef?.total ?? 0);

    if (totalRefs > 0) {
      throw conflict(
        'Cannot delete image because it is still used by an active product, category, banner, or shop logo. Remove the reference first.',
        'IMAGE_IN_USE'
      );
    }

    const { cloudName, apiKey, apiSecret } = this.ensureConfigured();
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `public_id=${asset.public_id}&timestamp=${timestamp}`;
    const signature = await sha1Hex(`${paramsToSign}${apiSecret}`);

    const form = new FormData();
    form.append('public_id', asset.public_id);
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);

    const destroyRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
      {
        method: 'POST',
        body: form,
      }
    );

    if (!destroyRes.ok) {
      throw new AppError(502, 'CLOUDINARY_DELETE_FAILED', 'Failed to remove media asset from storage');
    }

    await this.env.DB.prepare('DELETE FROM image_assets WHERE id = ?').bind(asset.id).run();

    await this.audit.log({
      adminId,
      actionType: 'IMAGE_DELETED',
      resourceType: 'image_asset',
      resourceId: asset.id,
      metadata: { publicId: asset.public_id, folder: asset.folder },
    });

    return { deleted: true, assetId: asset.id };
  }

  /**
   * Public rate-limited upload for Custom Cake Reference Images.
   * Performs server-side file size & magic-byte validation and uploads to Cloudinary
   * without ever exposing signing secrets or admin endpoints to the public browser.
   */
  async uploadPublicCustomRequestReference(request: Request) {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      throw badRequest('Upload must be multipart/form-data', 'INVALID_CONTENT_TYPE');
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      throw badRequest('Image file is required', 'VALIDATION_ERROR');
    }

    if (file.size <= 0 || file.size > MAX_PUBLIC_UPLOAD_BYTES) {
      throw badRequest('Reference image must be under 3 MB', 'FILE_TOO_LARGE');
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = detectImageTypeFromBytes(bytes);
    if (!detected) {
      throw badRequest(
        'Only valid JPEG, PNG, WebP, or AVIF image files are accepted',
        'INVALID_IMAGE_FILE'
      );
    }

    const { cloudName, apiKey, apiSecret, folderRoot } = this.ensureConfigured();
    const folder = `${folderRoot}/custom-requests`;
    const timestamp = Math.floor(Date.now() / 1000);
    const allowedFormats = 'jpg,jpeg,png,webp,avif';
    const paramsToSign = `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}`;
    const signature = await sha1Hex(`${paramsToSign}${apiSecret}`);

    const outbound = new FormData();
    outbound.append('file', new Blob([bytes], { type: `image/${detected}` }), `reference.${detected}`);
    outbound.append('api_key', apiKey);
    outbound.append('timestamp', String(timestamp));
    outbound.append('folder', folder);
    outbound.append('allowed_formats', allowedFormats);
    outbound.append('signature', signature);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: 'POST', body: outbound }
    );

    if (!uploadRes.ok) {
      throw new AppError(502, 'UPLOAD_FAILED', 'Unable to store reference image right now');
    }

    const json = (await uploadRes.json()) as {
      public_id?: string;
      secure_url?: string;
      width?: number;
      height?: number;
      format?: string;
      bytes?: number;
    };

    if (!json.secure_url || !json.public_id) {
      throw new AppError(502, 'UPLOAD_FAILED', 'Invalid response from media storage');
    }

    const assetId = generateId();
    await this.env.DB.prepare(
      `INSERT INTO image_assets (
         id, public_id, secure_url, folder, width, height, format, resource_type, bytes, created_by_admin_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'image', ?, NULL)`
    )
      .bind(
        assetId,
        json.public_id,
        json.secure_url,
        folder,
        json.width ?? 0,
        json.height ?? 0,
        json.format ?? detected,
        json.bytes ?? file.size
      )
      .run();

    return {
      secureUrl: json.secure_url,
      publicId: json.public_id,
    };
  }
}
