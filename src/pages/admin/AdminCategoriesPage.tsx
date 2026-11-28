import React, { useEffect, useState } from 'react';
import { AlertCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { ImageManager } from '@/src/components/admin/ImageManager';
import { SafeImage } from '@/src/components/common/SafeImage';
import {
  ApiCategory,
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '@/src/lib/api/categories';
import { ApiClientError } from '@/src/lib/api/client';
import { optimizeCloudinaryUrl } from '@/src/lib/cloudinary';

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiCategory | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const list = await fetchAdminCategories();
      setCategories(list);
      setError('');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load categories.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setImageUrl('');
    setSortOrder(String(categories.length));
    setIsActive(true);
    setError('');
    setIsModalOpen(true);
  };

  const openEdit = (cat: ApiCategory) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setImageUrl(cat.imageUrl || '');
    setSortOrder(String(cat.sortOrder ?? 0));
    setIsActive(cat.isActive !== false);
    setError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        description: description.trim(),
        image_url: imageUrl.trim(),
        sort_order: Number.parseInt(sortOrder, 10) || 0,
        is_active: isActive,
      };
      if (editing) {
        await updateAdminCategory(editing.id, payload);
      } else {
        await createAdminCategory(payload);
      }
      setIsModalOpen(false);
      await loadCategories();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError('');
    try {
      await deleteAdminCategory(deleteTarget.id);
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to delete category.'
      );
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Categories">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#8A7770]">
            Organize cake collections, display ordering, and category imagery.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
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
            Loading categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#8A7770] bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl">
            No categories created yet. Add your first collection (e.g. Signature Cakes, Bento Cakes).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#F7EFE8]">
                  <SafeImage
                    src={optimizeCloudinaryUrl(cat.imageUrl, 500)}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-medium text-[#292321]">
                          {cat.name}
                        </h3>
                        <p className="text-[11px] text-[#8A7770]">
                          /{cat.slug} · Order #{cat.sortOrder}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#633D3D] tabular-nums">
                        {cat.productCount ?? 0} cakes
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#8A7770] leading-relaxed">
                      {cat.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EDE3DC] flex items-center justify-between">
                    <span className="text-xs text-[#8A7770]">
                      {cat.isActive !== false ? 'Active' : 'Hidden'}
                    </span>
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        aria-label={`Edit ${cat.name}`}
                        className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#F7EFE8]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        aria-label={`Delete ${cat.name}`}
                        className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#E8BFC2]/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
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
                {editing ? `Edit Category — ${editing.name}` : 'Add Category'}
              </h2>
              <button
                type="button"
                onClick={() => !saving && setIsModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Signature Cakes"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="signature-cakes"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                />
              </div>

              <ImageManager
                mode="single"
                category="categories"
                label="Category Cover Image"
                value={imageUrl}
                onChange={setImageUrl}
              />

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Sort Order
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
                  <span>Active on Storefront</span>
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
                  className="px-5 py-2 text-sm font-medium bg-[#292321] text-[#FFF9F3] rounded-lg hover:bg-[#633D3D] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#292321]/45"
            onClick={() => !saving && setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 shadow-xl">
            <h2 className="font-serif text-xl font-semibold text-[#292321]">
              Delete Category?
            </h2>
            <p className="mt-2 text-sm text-[#8A7770]">
              Remove <span className="font-medium text-[#292321]">{deleteTarget.name}</span>?
              Categories with assigned products are protected from deletion.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm text-[#633D3D] border border-[#EDE3DC] rounded-lg hover:bg-[#F7EFE8]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-5 py-2 text-sm font-medium bg-[#633D3D] text-[#FFF9F3] rounded-lg hover:bg-[#292321] disabled:opacity-60"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
