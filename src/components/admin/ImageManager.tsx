import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
} from 'lucide-react';
import { SafeImage } from '@/src/components/common/SafeImage';
import { deleteAdminImageAsset } from '@/src/lib/api/images';
import {
  CloudinaryCategory,
  optimizeCloudinaryUrl,
  uploadAdminImageToCloudinary,
} from '@/src/lib/cloudinary';

interface SingleImageManagerProps {
  mode: 'single';
  category: CloudinaryCategory;
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  helperText?: string;
}

interface GalleryImageManagerProps {
  mode: 'gallery';
  category: CloudinaryCategory;
  label: string;
  thumbnailUrl: string;
  galleryUrls: string[];
  onChange: (nextThumbnail: string, nextGallery: string[]) => void;
  helperText?: string;
}

type ImageManagerProps = SingleImageManagerProps | GalleryImageManagerProps;

export function ImageManager(props: ImageManagerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setError('');
    setUploading(true);
    setProgress(5);

    try {
      if (props.mode === 'single') {
        const asset = await uploadAdminImageToCloudinary(files[0], props.category, setProgress);
        props.onChange(asset.secureUrl);
      } else {
        const uploadedUrls: string[] = [];
        for (let i = 0; i < files.length; i++) {
          const asset = await uploadAdminImageToCloudinary(
            files[i],
            props.category,
            (pct) => {
              const overall = Math.round(((i + pct / 100) / files.length) * 100);
              setProgress(overall);
            }
          );
          uploadedUrls.push(asset.secureUrl);
        }
        const combined = [...props.galleryUrls];
        for (const u of uploadedUrls) {
          if (!combined.includes(u)) combined.push(u);
        }
        const nextThumb = props.thumbnailUrl || combined[0] || '';
        props.onChange(nextThumb, combined.slice(0, 8));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to upload image. Verify Cloudinary configuration.'
      );
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemoveUrl = async (targetUrl: string) => {
    setError('');
    if (props.mode === 'single') {
      props.onChange('');
    } else {
      const nextGallery = props.galleryUrls.filter((u) => u !== targetUrl);
      const nextThumb =
        props.thumbnailUrl === targetUrl ? nextGallery[0] || '' : props.thumbnailUrl;
      props.onChange(nextThumb, nextGallery);
    }

    // Attempt server-side Cloudinary destroy if asset is registered & unreferenced
    if (targetUrl.includes('res.cloudinary.com')) {
      try {
        await deleteAdminImageAsset({ secureUrl: targetUrl });
      } catch {
        // Asset may still be referenced until entity saves; safe to keep in Cloudinary
      }
    }
  };

  if (props.mode === 'single') {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <label className="block text-sm font-medium text-[#292321]">{props.label}</label>
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F7EFE8] border border-[#EDE3DC] text-[#633D3D] rounded-lg hover:bg-[#E8BFC2]/25 transition-colors disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5" />
            )}
            <span>{props.value ? 'Replace Image' : 'Upload Image'}</span>
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileSelect}
          className="hidden"
        />

        {uploading && (
          <div className="space-y-1">
            <div className="h-1.5 w-full bg-[#F7EFE8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#633D3D] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-[11px] text-[#8A7770]">Uploading to media library ({progress}%)...</p>
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-lg bg-[#E8BFC2]/25 border border-[#C98F94] flex items-center gap-2 text-xs text-[#633D3D]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-start">
          {props.value ? (
            <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-[#EDE3DC] bg-[#F7EFE8] shrink-0">
              <SafeImage
                src={optimizeCloudinaryUrl(props.value, 320)}
                alt={props.label}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => void handleRemoveUrl(props.value)}
                aria-label="Remove image"
                className="absolute top-1.5 right-1.5 p-1 rounded-md bg-[#292321]/80 text-[#FFF9F3] hover:bg-[#633D3D]"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="w-24 h-24 rounded-xl border border-dashed border-[#C98F94]/60 bg-[#FFF9F3] flex items-center justify-center text-[#8A7770] text-xs shrink-0">
              No image
            </div>
          )}

          <div className="flex-1 w-full space-y-1.5">
            <input
              type="text"
              value={props.value}
              onChange={(e) => props.onChange(e.target.value)}
              placeholder="Upload via Cloudinary or paste image URL (/assets/... or https://...)"
              className="w-full px-3.5 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
            />
            {props.helperText && (
              <p className="text-[11px] text-[#8A7770]">{props.helperText}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Multi-image gallery mode (thumbnail + ordered gallery)
  const uniqueImages = Array.from(
    new Set([props.thumbnailUrl, ...props.galleryUrls].filter(Boolean))
  );

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= uniqueImages.length) return;
    const copy = [...uniqueImages];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    props.onChange(props.thumbnailUrl || copy[0] || '', copy);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <label className="block text-sm font-medium text-[#292321]">{props.label}</label>
          <p className="text-[11px] text-[#8A7770]">
            {props.helperText || 'Upload up to 8 images. Mark your primary cover image.'}
          </p>
        </div>
        <button
          type="button"
          disabled={uploading || uniqueImages.length >= 8}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F7EFE8] border border-[#EDE3DC] text-[#633D3D] rounded-lg hover:bg-[#E8BFC2]/25 transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5" />
          )}
          <span>Upload Photos</span>
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={handleFileSelect}
        className="hidden"
      />

      {uploading && (
        <div className="space-y-1">
          <div className="h-1.5 w-full bg-[#F7EFE8] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#633D3D] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-[#8A7770]">Uploading to Cloudinary ({progress}%)...</p>
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-lg bg-[#E8BFC2]/25 border border-[#C98F94] flex items-center gap-2 text-xs text-[#633D3D]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {uniqueImages.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {uniqueImages.map((url, idx) => {
            const isPrimary = url === (props.thumbnailUrl || uniqueImages[0]);
            return (
              <div
                key={url}
                className={`rounded-xl border overflow-hidden bg-[#FFF9F3] ${
                  isPrimary ? 'border-[#633D3D] ring-1 ring-[#633D3D]/30' : 'border-[#EDE3DC]'
                }`}
              >
                <div className="relative aspect-square bg-[#F7EFE8]">
                  <SafeImage
                    src={optimizeCloudinaryUrl(url, 320)}
                    alt={`Cake photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {isPrimary && (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-medium bg-[#292321]/85 text-[#FFF9F3] rounded">
                      Cover
                    </span>
                  )}
                </div>
                <div className="p-1.5 flex items-center justify-between gap-1 bg-[#FFFFFF]">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveImage(idx, -1)}
                      aria-label="Move image left"
                      className="p-1 text-[#8A7770] hover:text-[#292321] disabled:opacity-30"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === uniqueImages.length - 1}
                      onClick={() => moveImage(idx, 1)}
                      aria-label="Move image right"
                      className="p-1 text-[#8A7770] hover:text-[#292321] disabled:opacity-30"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => props.onChange(url, uniqueImages)}
                        title="Set as primary thumbnail"
                        className="p-1 text-[#8A7770] hover:text-[#633D3D]"
                      >
                        <Star className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleRemoveUrl(url)}
                      title="Remove image"
                      className="p-1 text-[#8A7770] hover:text-[#633D3D]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-5 rounded-xl border border-dashed border-[#EDE3DC] bg-[#FFF9F3] text-center text-xs text-[#8A7770]">
          No cake photos added yet. Click Upload Photos to select JPG, PNG, WebP, or AVIF images.
        </div>
      )}
    </div>
  );
}
