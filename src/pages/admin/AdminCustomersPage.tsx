import React, { useEffect, useState } from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { ApiClientError } from '@/src/lib/api/client';
import { AdminCustomerRecord, fetchAdminCustomers } from '@/src/lib/api/orders';
import { formatBDT } from '@/src/lib/format';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  const loadCustomers = async (q?: string) => {
    setLoading(true);
    try {
      const list = await fetchAdminCustomers(q);
      setCustomers(list);
      setError('');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load customer records.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    void loadCustomers(search.trim() || undefined);
  };

  const totalPages = Math.max(1, Math.ceil(customers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCustomers = customers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <AdminLayout title="Customers">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#8A7770]">
            Customer order history and verified spend aggregated from D1 orders.
          </p>
          <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7770] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or phone..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-[#292321] text-[#FFF9F3] rounded-lg hover:bg-[#633D3D]"
            >
              Find
            </button>
          </form>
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
            <div className="p-8 text-center text-sm text-[#8A7770]">Loading customers...</div>
          ) : customers.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8A7770]">
              No customers found yet. Customers are created automatically upon order checkout.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7EFE8]/70 text-xs text-[#8A7770] border-b border-[#EDE3DC]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Customer</th>
                    <th className="px-6 py-3.5 font-medium">Phone</th>
                    <th className="px-6 py-3.5 font-medium">Total Orders</th>
                    <th className="px-6 py-3.5 font-medium">Completed</th>
                    <th className="px-6 py-3.5 font-medium">Verified Spend</th>
                    <th className="px-6 py-3.5 font-medium">Latest Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE3DC]">
                  {paginatedCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FFF9F3]/60">
                      <td className="px-6 py-4">
                        <p className="font-medium text-[#292321]">{c.fullName}</p>
                        {c.email && <p className="text-xs text-[#8A7770]">{c.email}</p>}
                      </td>
                      <td className="px-6 py-4 text-[#633D3D] tabular-nums whitespace-nowrap">
                        {c.phone}
                      </td>
                      <td className="px-6 py-4 tabular-nums">{c.totalOrders}</td>
                      <td className="px-6 py-4 tabular-nums">{c.completedOrders}</td>
                      <td className="px-6 py-4 font-medium text-[#292321] tabular-nums">
                        {formatBDT(c.totalSpentBdt)}
                      </td>
                      <td className="px-6 py-4 text-xs text-[#8A7770] tabular-nums whitespace-nowrap">
                        {c.latestOrderAt ? new Date(c.latestOrderAt).toLocaleDateString() : '—'}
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
                Page {safePage} of {totalPages} ({customers.length} customers)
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
    </AdminLayout>
  );
}
