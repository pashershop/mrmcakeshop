import React, { useEffect, useState } from 'react';
import { AlertCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { ApiClientError } from '@/src/lib/api/client';
import {
  ApiCoupon,
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCoupons,
  updateAdminCoupon,
} from '@/src/lib/api/marketing';
import { formatBDT } from '@/src/lib/format';

export function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<ApiCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiCoupon | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiCoupon | null>(null);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'Percentage' | 'Fixed BDT'>('Percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrder, setMinOrder] = useState('1500');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const list = await fetchAdminCoupons();
      setCoupons(list);
      setError('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load coupons.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCoupons();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setCode('');
    setDiscountType('Percentage');
    setDiscountValue('10');
    setMinOrder('1500');
    setStartsAt('');
    setExpiresAt('');
    setIsActive(true);
    setError('');
    setIsModalOpen(true);
  };

  const openEdit = (c: ApiCoupon) => {
    setEditing(c);
    setCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(String(c.discountValue));
    setMinOrder(String(c.minimumOrderBdt));
    setStartsAt(c.startsAt ? c.startsAt.slice(0, 10) : '');
    setExpiresAt(c.expiresAt ? c.expiresAt.slice(0, 10) : '');
    setIsActive(c.isActive);
    setError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        discount_type: discountType,
        discount_value: Number(discountValue) || 0,
        minimum_order: Number(minOrder) || 0,
        is_active: isActive,
        starts_at: startsAt ? `${startsAt}T00:00:00Z` : null,
        expires_at: expiresAt ? `${expiresAt}T23:59:59Z` : null,
      };
      if (editing) {
        await updateAdminCoupon(editing.id, payload);
      } else {
        await createAdminCoupon(payload);
      }
      setIsModalOpen(false);
      await loadCoupons();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save coupon.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c: ApiCoupon) => {
    try {
      await updateAdminCoupon(c.id, {
        code: c.code,
        discount_type: c.discountType,
        discount_value: c.discountValue,
        minimum_order: c.minimumOrderBdt,
        is_active: !c.isActive,
        starts_at: c.startsAt,
        expires_at: c.expiresAt,
      });
      setCoupons((prev) =>
        prev.map((item) => (item.id === c.id ? { ...item, isActive: !item.isActive } : item))
      );
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to toggle coupon.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteAdminCoupon(deleteTarget.id);
      setCoupons((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to delete coupon.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout title="Coupons & Promotions">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#8A7770]">
            Manage promotional codes enforced server-side during customer checkout.
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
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

        <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#8A7770]">Loading coupons...</div>
          ) : coupons.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8A7770]">
              No promotional coupons created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7EFE8]/70 text-xs text-[#8A7770] border-b border-[#EDE3DC]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Code</th>
                    <th className="px-6 py-3.5 font-medium">Discount</th>
                    <th className="px-6 py-3.5 font-medium">Minimum Order</th>
                    <th className="px-6 py-3.5 font-medium">Window</th>
                    <th className="px-6 py-3.5 font-medium">Status</th>
                    <th className="px-6 py-3.5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE3DC]">
                  {coupons.map((coupon) => (
                    <tr key={coupon.id} className="hover:bg-[#FFF9F3]/60">
                      <td className="px-6 py-4 font-semibold text-[#633D3D] tracking-wide">
                        {coupon.code}
                      </td>
                      <td className="px-6 py-4 tabular-nums">
                        {coupon.discountType === 'Percentage'
                          ? `${coupon.discountValue}%`
                          : formatBDT(coupon.discountValue)}
                      </td>
                      <td className="px-6 py-4 tabular-nums">
                        {formatBDT(coupon.minimumOrderBdt)}
                      </td>
                      <td className="px-6 py-4 text-xs text-[#8A7770] tabular-nums">
                        {coupon.expiresAt ? `Until ${coupon.expiresAt.slice(0, 10)}` : 'No expiry'}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => void handleToggle(coupon)}
                          className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                            coupon.isActive
                              ? 'bg-[#292321] text-[#FFF9F3] border-[#292321]'
                              : 'bg-[#F7EFE8] text-[#8A7770] border-[#EDE3DC]'
                          }`}
                        >
                          {coupon.isActive ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(coupon)}
                            aria-label={`Edit ${coupon.code}`}
                            className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#F7EFE8]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(coupon)}
                            aria-label={`Delete ${coupon.code}`}
                            className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#E8BFC2]/30"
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
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#292321]/50"
            onClick={() => !saving && setIsModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 shadow-xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#EDE3DC]">
              <h2 className="font-serif text-xl font-semibold text-[#633D3D]">
                {editing ? `Edit Coupon — ${editing.code}` : 'Create Coupon'}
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
                  Coupon Code
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="MAISON10"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    Discount Type
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as 'Percentage' | 'Fixed BDT')
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                  >
                    <option value="Percentage">Percentage (%)</option>
                    <option value="Fixed BDT">Fixed BDT (৳)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1">
                    {discountType === 'Percentage' ? 'Percent (%)' : 'Amount (BDT)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={discountType === 'Percentage' ? 90 : 500000}
                    required
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1">
                  Minimum Order (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#292321] mb-1">
                    Starts On (optional)
                  </label>
                  <input
                    type="date"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#292321] mb-1">
                    Expires On (optional)
                  </label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#292321] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#633D3D]"
                />
                <span>Coupon is Active</span>
              </label>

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
                  {saving ? 'Saving...' : editing ? 'Save Coupon' : 'Create Coupon'}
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
              Delete Coupon?
            </h2>
            <p className="mt-2 text-sm text-[#8A7770]">
              Remove <span className="font-medium text-[#292321]">{deleteTarget.code}</span>?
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
                className="px-5 py-2 text-sm font-medium bg-[#633D3D] text-[#FFF9F3] rounded-lg hover:bg-[#292321]"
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
