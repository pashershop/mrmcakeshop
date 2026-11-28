import React, { useEffect, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { ImageManager } from '@/src/components/admin/ImageManager';
import { SafeImage } from '@/src/components/common/SafeImage';
import { ApiCategory, fetchAdminCategories } from '@/src/lib/api/categories';
import { ApiClientError } from '@/src/lib/api/client';
import {
  ApiProduct,
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminProducts,
  updateAdminProduct,
} from '@/src/lib/api/products';
import { optimizeCloudinaryUrl } from '@/src/lib/cloudinary';
import { formatBDT } from '@/src/lib/format';

interface VariantFormRow {
  id?: string;
  size: string;
  flavour: string;
  egg_type: 'With Egg' | 'Eggless';
  additional_price: string;
  is_available: boolean;
}

const DEFAULT_VARIANTS: VariantFormRow[] = [
  { size: '0.5 lb', flavour: 'Signature', egg_type: 'With Egg', additional_price: '-400', is_available: true },
  { size: '1 lb', flavour: 'Signature', egg_type: 'With Egg', additional_price: '0', is_available: true },
  { size: '2 lb', flavour: 'Signature', egg_type: 'With Egg', additional_price: '1000', is_available: true },
  { size: '3 lb', flavour: 'Signature', egg_type: 'With Egg', additional_price: '2100', is_available: true },
];

export function AdminProductsPage() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiProduct | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  // Form fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [basePrice, setBasePrice] = useState('1450');
  const [originalPrice, setOriginalPrice] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [preparationTime, setPreparationTime] = useState('24 hours advance notice');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [variants, setVariants] = useState<VariantFormRow[]>(DEFAULT_VARIANTS);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([fetchAdminProducts(), fetchAdminCategories()]);
      setProducts(prods);
      setCategories(cats);
      setError('');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load products from D1.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!isModalOpen && !deleteTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        if (deleteTarget) setDeleteTarget(null);
        else if (isModalOpen) setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, deleteTarget, saving]);

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = products.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setSlug('');
    setCategoryId(categories[0]?.id || '');
    setBasePrice('1450');
    setOriginalPrice('');
    setShortDesc('');
    setDescription('');
    setPreparationTime('24 hours advance notice');
    setThumbnailUrl('');
    setGalleryUrls([]);
    setIsFeatured(false);
    setIsBestseller(false);
    setIsAvailable(true);
    setVariants(DEFAULT_VARIANTS);
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (p: ApiProduct) => {
    setEditingProduct(p);
    setName(p.name);
    setSlug(p.slug);
    setCategoryId(p.categoryId);
    setBasePrice(String(p.basePrice));
    setOriginalPrice(p.originalPrice !== null ? String(p.originalPrice) : '');
    setShortDesc(p.shortDescription || '');
    setDescription(p.description || '');
    setPreparationTime(p.preparationTime || '24 hours advance notice');
    setThumbnailUrl(p.thumbnailUrl || '');
    setGalleryUrls(p.gallery || []);
    setIsFeatured(Boolean(p.isFeatured));
    setIsBestseller(Boolean(p.isBestseller));
    setIsAvailable(p.isAvailable !== false);
    setVariants(
      p.variants && p.variants.length > 0
        ? p.variants.map((v) => ({
            id: v.id,
            size: v.size,
            flavour: v.flavour,
            egg_type: v.eggType,
            additional_price: String(v.additionalPrice),
            is_available: v.isAvailable,
          }))
        : DEFAULT_VARIANTS
    );
    setError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !categoryId) {
      setError('Cake name and category are required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        category_id: categoryId,
        base_price: Math.max(0, Number(basePrice) || 0),
        original_price: originalPrice.trim() ? Number(originalPrice) : null,
        short_description: shortDesc.trim(),
        description: description.trim(),
        preparation_time: preparationTime.trim() || '24 hours advance notice',
        thumbnail_url: thumbnailUrl || galleryUrls[0] || '',
        gallery: Array.from(new Set([thumbnailUrl, ...galleryUrls].filter(Boolean))),
        is_featured: isFeatured,
        is_bestseller: isBestseller,
        is_available: isAvailable,
        variants: variants
          .filter((v) => v.size.trim() && v.flavour.trim())
          .map((v) => ({
            id: v.id,
            size: v.size.trim(),
            flavour: v.flavour.trim(),
            egg_type: v.egg_type,
            additional_price: Number(v.additional_price) || 0,
            is_available: v.is_available,
          })),
      };

      if (editingProduct) {
        const updated = await updateAdminProduct(editingProduct.id, payload);
        setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      } else {
        const created = await createAdminProduct(payload);
        setProducts((prev) => [created, ...prev]);
      }

      setIsModalOpen(false);
      setEditingProduct(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save cake.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteAdminProduct(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete product.');
    } finally {
      setSaving(false);
    }
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        size: '1 lb',
        flavour: 'Signature',
        egg_type: 'Eggless',
        additional_price: '150',
        is_available: true,
      },
    ]);
  };

  const updateVariant = (idx: number, patch: Partial<VariantFormRow>) => {
    setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const removeVariant = (idx: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <AdminLayout title="Products">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#8A7770]">
            Create and manage cakes, sizes, flavours, egg/eggless variants, and Cloudinary photography.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            disabled={categories.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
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

        {!loading && categories.length === 0 && (
          <div className="p-4 rounded-xl bg-[#F7EFE8] border border-[#EDE3DC] text-sm text-[#633D3D]">
            Create at least one active category before adding your first cake.
          </div>
        )}

        <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#8A7770]">Loading cake catalog...</div>
          ) : products.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8A7770]">
              No cakes saved in D1 yet. Click &ldquo;Add Product&rdquo; to publish your first cake.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7EFE8]/70 text-xs text-[#8A7770] border-b border-[#EDE3DC]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Cake</th>
                    <th className="px-6 py-3.5 font-medium">Category</th>
                    <th className="px-6 py-3.5 font-medium">Base Price</th>
                    <th className="px-6 py-3.5 font-medium">Variants</th>
                    <th className="px-6 py-3.5 font-medium">Status</th>
                    <th className="px-6 py-3.5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE3DC]">
                  {paginatedProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-[#FFF9F3]/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F7EFE8] shrink-0">
                            <SafeImage
                              src={optimizeCloudinaryUrl(product.thumbnailUrl, 200)}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-medium text-[#292321]">{product.name}</p>
                            <p className="text-xs text-[#8A7770]">
                              {product.isFeatured ? 'Featured · ' : ''}
                              {product.isBestseller ? 'Bestseller · ' : ''}
                              /{product.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[#633D3D] whitespace-nowrap">
                        {product.categoryName || 'Uncategorized'}
                      </td>
                      <td className="px-6 py-4 font-medium text-[#292321] tabular-nums whitespace-nowrap">
                        {formatBDT(product.basePrice)}
                      </td>
                      <td className="px-6 py-4 text-xs text-[#8A7770] tabular-nums whitespace-nowrap">
                        {product.variants?.length ?? 0} option(s)
                      </td>
                      <td className="px-6 py-4 text-xs whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            product.isAvailable !== false
                              ? 'bg-[#F7EFE8] text-[#633D3D] border-[#EDE3DC]'
                              : 'bg-[#E8BFC2]/25 text-[#8A7770] border-[#C98F94]/40'
                          }`}
                        >
                          {product.isAvailable !== false ? 'Available' : 'Hidden'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#F7EFE8] transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Delete ${product.name}`}
                            className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#E8BFC2]/30 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="px-6 py-3.5 border-t border-[#EDE3DC] bg-[#FFF9F3]/60 flex items-center justify-between text-xs text-[#8A7770]">
              <span className="tabular-nums">
                Page {safePage} of {totalPages} ({products.length} products)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#633D3D] hover:bg-[#F7EFE8] disabled:opacity-45"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#633D3D] hover:bg-[#F7EFE8] disabled:opacity-45"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#292321]/50"
            onClick={() => !saving && setIsModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#EDE3DC]">
              <h2 className="font-serif text-xl font-semibold text-[#633D3D]">
                {editingProduct ? `Edit Cake — ${editingProduct.name}` : 'Add New Cake'}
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

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Cake Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Pistachio Rose Tres Leches"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    URL Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="auto-generated-from-name"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Category
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Base Price (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums focus:outline-none focus:border-[#633D3D]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Compare Price (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="e.g. 1650"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Short Editorial Summary
                  </label>
                  <textarea
                    rows={2}
                    value={shortDesc}
                    onChange={(e) => setShortDesc(e.target.value)}
                    placeholder="Single-line tasting note..."
                    className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Preparation Time Notice
                  </label>
                  <input
                    type="text"
                    value={preparationTime}
                    onChange={(e) => setPreparationTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1">
                  Full Patisserie Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Layers, sponge texture, buttercream, and finishing details..."
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                />
              </div>

              <ImageManager
                mode="gallery"
                category="products"
                label="Product Photography"
                thumbnailUrl={thumbnailUrl}
                galleryUrls={galleryUrls}
                onChange={(thumb, gallery) => {
                  setThumbnailUrl(thumb);
                  setGalleryUrls(gallery);
                }}
              />

              {/* Variants Editor */}
              <div className="space-y-3 pt-2 border-t border-[#EDE3DC]">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-[#292321]">
                      Cake Sizes, Flavours &amp; Egg Options
                    </h3>
                    <p className="text-[11px] text-[#8A7770]">
                      Additional price (BDT) adds to or subtracts from base price at checkout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="px-3 py-1.5 text-xs font-medium bg-[#F7EFE8] border border-[#EDE3DC] text-[#633D3D] rounded-lg hover:bg-[#E8BFC2]/25"
                  >
                    + Add Variant
                  </button>
                </div>

                <div className="space-y-2">
                  {variants.map((v, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-[#FFF9F3] p-2.5 rounded-lg border border-[#EDE3DC]"
                    >
                      <input
                        type="text"
                        value={v.size}
                        onChange={(e) => updateVariant(idx, { size: e.target.value })}
                        placeholder="1 lb"
                        className="col-span-3 px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#EDE3DC] rounded"
                      />
                      <input
                        type="text"
                        value={v.flavour}
                        onChange={(e) => updateVariant(idx, { flavour: e.target.value })}
                        placeholder="Flavour"
                        className="col-span-3 px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#EDE3DC] rounded"
                      />
                      <select
                        value={v.egg_type}
                        onChange={(e) =>
                          updateVariant(idx, {
                            egg_type: e.target.value as 'With Egg' | 'Eggless',
                          })
                        }
                        className="col-span-3 px-2 py-1.5 text-xs bg-[#FFFFFF] border border-[#EDE3DC] rounded"
                      >
                        <option value="With Egg">With Egg</option>
                        <option value="Eggless">Eggless</option>
                      </select>
                      <input
                        type="number"
                        value={v.additional_price}
                        onChange={(e) => updateVariant(idx, { additional_price: e.target.value })}
                        placeholder="+BDT"
                        className="col-span-2 px-2 py-1.5 text-xs bg-[#FFFFFF] border border-[#EDE3DC] rounded tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => removeVariant(idx)}
                        aria-label="Remove variant"
                        className="col-span-1 p-1.5 text-[#8A7770] hover:text-[#633D3D] justify-self-end"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 text-sm text-[#292321]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Available for Sale</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestseller}
                    onChange={(e) => setIsBestseller(e.target.checked)}
                    className="accent-[#633D3D]"
                  />
                  <span>Mark as Bestseller</span>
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
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#292321]/45"
            onClick={() => !saving && setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 shadow-xl">
            <h2 className="font-serif text-xl font-semibold text-[#292321]">
              Delete Cake?
            </h2>
            <p className="mt-2 text-sm text-[#8A7770]">
              Are you sure you want to permanently remove{' '}
              <span className="font-medium text-[#292321]">{deleteTarget.name}</span> from the
              catalog? Existing order snapshots will remain intact.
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
                onClick={handleConfirmDelete}
                className="px-5 py-2 text-sm font-medium bg-[#633D3D] text-[#FFF9F3] rounded-lg hover:bg-[#292321] disabled:opacity-60"
              >
                {saving ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
