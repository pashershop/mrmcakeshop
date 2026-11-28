import React, { useEffect, useState } from 'react';
import { AlertCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { ImageManager } from '@/src/components/admin/ImageManager';
import { SafeImage } from '@/src/components/common/SafeImage';
import { ApiClientError } from '@/src/lib/api/client';
import {
  ApiBanner,
  createAdminBanner,
  deleteAdminBanner,
  fetchAdminBanners,
  updateAdminBanner,
} from '@/src/lib/api/marketing';
import { optimizeCloudinaryUrl } from '@/src/lib/cloudinary';

export function AdminBannersPage() {
  const [banners, setBanners] = useState<ApiBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiBanner | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [buttonText, setButtonText] = useState('Explore Cakes');
  const [buttonLink, setButtonLink] = useState('/cakes');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  const loadBanners = async () => {
    setLoading(true);
    try {
      const list = await fetchAdminBanners();
      setBanners(list);
      setError('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load banners.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBanners();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setImageUrl('');
    setButtonText('Explore Cakes');
    setButtonLink('/cakes');
    setSortOrder(String(banners.length));
    setIsActive(true);
    setError('');
    setIsModalOpen(true);
  };

  const openEdit = (b: ApiBanner) => {
    setEditing(b);
    setTitle(b.title);
    setSubtitle(b.subtitle || '');
    setImageUrl(b.imageUrl || '');
    setButtonText(b.buttonText || '');
    setButtonLink(b.buttonLink || '/cakes');
    setSortOrder(String(b.sortOrder ?? 0));
    setIsActive(b.isActive !== false);
    setError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim(),
        image_url: imageUrl.trim(),
        button_text: buttonText.trim(),
        button_link: buttonLink.trim() || '/cakes',
        sort_order: Number.parseInt(sortOrder, 10) || 0,
        is_active: isActive,
      };
      if (editing) {
        await updateAdminBanner(editing.id, payload);
      } else {
        await createAdminBanner(payload);
      }
      setIsModalOpen(false);
      await loadBanners();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save banner.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await deleteAdminBanner(id);
      setBanners((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to delete banner.');
    }
  };

  return (
    <AdminLayout title="Homepage Banners">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#8A7770]">
            Manage storefront hero banners, editorial calls-to-action, and display ordering.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Banner</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-[#E8BFC2]/25 border border-[#C98F94] flex items-center gap-2.5 text-sm text-[#633D3D]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center text-sm text-[#8A7770] bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl">
            Loading banners...
          </div>
        ) : banners.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#8A7770] bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl">
            No custom banners configured yet. Storefront defaults to the editorial Maison Cake hero.
          </div>
        ) : (
          <div className="space-y-4">
            {banners.map((banner) => (
              <div
                key={banner.id}
                className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="flex items-start gap-4 flex-1">
                  {banner.imageUrl && (
                    <div className="w-24 h-16 rounded-lg overflow-hidden bg-[#F7EFE8] shrink-0 border border-[#EDE3DC]">
                      <SafeImage
                        src={optimizeCloudinaryUrl(banner.imageUrl, 320)}
                        alt={banner.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-medium text-[#633D3D] bg-[#F7EFE8] px-2 py-0.5 rounded border border-[#EDE3DC]">
                        Order #{banner.sortOrder}
                      </span>
                      <h2 className="font-serif text-lg font-medium text-[#292321]">
                        {banner.title}
                      </h2>
                    </div>
                    {banner.subtitle && (
                      <p className="text-sm text-[#8A7770]">{banner.subtitle}</p>
                    )}
                    <p className="text-xs text-[#633D3D]">
                      CTA: {banner.buttonText || 'None'} → {banner.buttonLink}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-3 py-1 rounded-md text-xs font-medium border ${
                      banner.isActive !== false
                        ? 'bg-[#292321] text-[#FFF9F3] border-[#292321]'
                        : 'bg-[#F7EFE8] text-[#8A7770] border-[#EDE3DC]'
                    }`}
                  >
                    {banner.isActive !== false ? 'Active' : 'Inactive'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(banner)}
                    aria-label={`Edit ${banner.title}`}
                    className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#F7EFE8]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(banner.id)}
                    aria-label={`Delete ${banner.title}`}
                    className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#E8BFC2]/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#292321]/50"
            onClick={() => !saving && setIsModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#EDE3DC]">
              <h2 className="font-serif text-xl font-semibold text-[#633D3D]">
                {editing ? 'Edit Banner' : 'Create Banner'}
              </h2>
              <button
                type="button"
                onClick={() => !saving && setIsModalOpen(false)}
                className="p-1 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1">
                  Headline Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1">
                  Subtitle
                </label>
                <textarea
                  rows={2}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>

              <ImageManager
                mode="single"
                category="banners"
                label="Banner Photography"
                value={imageUrl}
                onChange={setImageUrl}
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Button Link (/cakes or https://)
                  </label>
                  <input
                    type="text"
                    value={buttonLink}
                    onChange={(e) => setButtonLink(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-[#292321] cursor-pointer pt-5">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Active on Homepage</span>
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-[#EDE3DC]">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-[#633D3D] border border-[#EDE3DC] rounded-lg hover:bg-[#F7EFE8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium bg-[#292321] text-[#FFF9F3] rounded-lg hover:bg-[#633D3D]"
                >
                  {saving ? 'Saving...' : editing ? 'Save Banner' : 'Create Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
