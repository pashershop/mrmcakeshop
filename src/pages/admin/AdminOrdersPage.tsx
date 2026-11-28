import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, ChevronLeft, ChevronRight, Eye, Search, X } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { OrderStatusBadge } from '@/src/components/admin/OrderStatusBadge';
import { ApiClientError } from '@/src/lib/api/client';
import {
  AdminOrderDetails,
  AdminOrderSummary,
  fetchAdminOrderDetails,
  fetchAdminOrders,
  updateAdminOrderStatus,
  verifyAdminOrderPayment,
} from '@/src/lib/api/orders';
import { formatBDT } from '@/src/lib/format';
import { OrderStatus } from '@/src/types';

const STATUS_FILTERS: Array<'All' | OrderStatus> = [
  'All',
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUS_OPTIONS = [
  'Unpaid',
  'Pending Verification',
  'Paid',
  'Failed',
  'Refunded',
];

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Status update form inside drawer
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Payment verification form inside drawer
  const [nextPaymentStatus, setNextPaymentStatus] = useState('');
  const [txReference, setTxReference] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  const loadOrders = async () => {
    setLoading(true);
    try {
      const list = await fetchAdminOrders({
        status: statusFilter,
        search: searchQuery.trim() || undefined,
        from: dateFrom || undefined,
        to: dateTo || undefined,
      });
      setOrders(list);
      setError('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    void loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    if (!selectedOrder && !detailLoading) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedOrder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOrder, detailLoading]);

  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = orders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadOrders();
  };

  const openOrderDrawer = async (orderId: string) => {
    setDetailLoading(true);
    setActionSuccess('');
    setError('');
    try {
      const detail = await fetchAdminOrderDetails(orderId);
      setSelectedOrder(detail);
      setNextStatus(detail.allowedNextStatuses[0] || detail.orderStatus);
      setStatusNote('');
      setInternalNotes(detail.internalNotes || '');
      setNextPaymentStatus(detail.paymentStatus);
      setTxReference(detail.paymentReference || '');
      setSenderNumber('');
      setPaymentNote('');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load order details.'
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !nextStatus) return;
    setSavingStatus(true);
    setError('');
    setActionSuccess('');
    try {
      const updated = await updateAdminOrderStatus(selectedOrder.id, {
        status: nextStatus,
        note: statusNote.trim() || undefined,
        internal_notes: internalNotes,
      });
      setSelectedOrder(updated);
      setNextStatus(updated.allowedNextStatuses[0] || updated.orderStatus);
      setStatusNote('');
      setActionSuccess('Order status updated and logged.');
      void loadOrders();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to update order status.'
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !nextPaymentStatus) return;
    setSavingPayment(true);
    setError('');
    setActionSuccess('');
    try {
      const updated = await verifyAdminOrderPayment(selectedOrder.id, {
        payment_status: nextPaymentStatus,
        transaction_reference: txReference.trim(),
        sender_number: senderNumber.trim(),
        notes: paymentNote.trim(),
      });
      setSelectedOrder(updated);
      setPaymentNote('');
      setActionSuccess('Payment status recorded.');
      void loadOrders();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to update payment status.'
      );
    } finally {
      setSavingPayment(false);
    }
  };

  return (
    <AdminLayout title="Orders">
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7770] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order ID, name, or phone..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-[#292321] text-[#FFF9F3] rounded-lg hover:bg-[#633D3D]"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="px-3 py-2 bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg"
            />
            <span className="text-[#8A7770]">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="px-3 py-2 bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                statusFilter === s
                  ? 'bg-[#292321] text-[#FFF9F3] border-[#292321]'
                  : 'bg-[#FFFFFF] text-[#633D3D] border-[#EDE3DC] hover:bg-[#F7EFE8]'
              }`}
            >
              {s}
            </button>
          ))}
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
            <div className="p-8 text-center text-sm text-[#8A7770]">Loading orders...</div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#8A7770]">
              No matching orders found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7EFE8]/70 text-xs text-[#8A7770] border-b border-[#EDE3DC]">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Order ID</th>
                    <th className="px-5 py-3.5 font-medium">Customer</th>
                    <th className="px-5 py-3.5 font-medium">Delivery Slot</th>
                    <th className="px-5 py-3.5 font-medium">Payment</th>
                    <th className="px-5 py-3.5 font-medium">Total</th>
                    <th className="px-5 py-3.5 font-medium">Status</th>
                    <th className="px-5 py-3.5 font-medium text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE3DC]">
                  {paginatedOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FFF9F3]/60">
                      <td className="px-5 py-4 font-medium text-[#633D3D] tabular-nums whitespace-nowrap">
                        {order.orderNumber}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#292321]">{order.customerName}</p>
                        <p className="text-xs text-[#8A7770] tabular-nums">
                          {order.customerPhone} · {order.area}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#8A7770] tabular-nums whitespace-nowrap">
                        <p className="text-[#292321]">{order.deliveryDate}</p>
                        <p>{order.deliveryTime}</p>
                      </td>
                      <td className="px-5 py-4 text-xs whitespace-nowrap">
                        <p className="text-[#292321]">{order.paymentMethod}</p>
                        <p className="text-[#8A7770]">{order.paymentStatus}</p>
                      </td>
                      <td className="px-5 py-4 font-medium text-[#292321] tabular-nums whitespace-nowrap">
                        {formatBDT(order.totalBdt)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <OrderStatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void openOrderDrawer(order.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#EDE3DC] text-[#633D3D] rounded-lg hover:bg-[#F7EFE8]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="px-5 py-3.5 border-t border-[#EDE3DC] bg-[#FFF9F3]/60 flex items-center justify-between text-xs text-[#8A7770]">
              <span className="tabular-nums">
                Page {safePage} of {totalPages} ({orders.length} orders)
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

      {/* Order Detail & Management Drawer */}
      {(selectedOrder || detailLoading) && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#292321]/45"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative z-10 w-full max-w-2xl bg-[#FFFFFF] h-full overflow-y-auto border-l border-[#EDE3DC] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#EDE3DC]">
              <div>
                <p className="text-xs text-[#8A7770]">Order Management</p>
                <h2 className="font-serif text-xl font-semibold text-[#633D3D] tabular-nums">
                  {selectedOrder?.orderNumber || 'Loading...'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close details"
                className="p-1.5 text-[#8A7770] hover:text-[#292321]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionSuccess && (
              <div className="p-3 rounded-lg bg-[#F7EFE8] border border-[#EDE3DC] flex items-center gap-2 text-xs text-[#633D3D]">
                <Check className="w-4 h-4 text-[#C98F94]" />
                <span>{actionSuccess}</span>
              </div>
            )}

            {detailLoading || !selectedOrder ? (
              <p className="text-sm text-[#8A7770]">Loading order details...</p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-xl p-4">
                  <div>
                    <p className="text-xs text-[#8A7770]">Customer</p>
                    <p className="font-medium text-[#292321]">{selectedOrder.customerName}</p>
                    <p className="text-xs text-[#633D3D] tabular-nums">
                      {selectedOrder.customerPhone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8A7770]">Delivery Address</p>
                    <p className="text-[#292321]">{selectedOrder.deliveryAddress}</p>
                    <p className="text-xs text-[#8A7770]">
                      {selectedOrder.area}, {selectedOrder.district} · {selectedOrder.deliveryDate} (
                      {selectedOrder.deliveryTime})
                    </p>
                  </div>
                  {selectedOrder.orderNotes && (
                    <div className="sm:col-span-2 pt-2 border-t border-[#EDE3DC]">
                      <p className="text-xs text-[#8A7770]">Customer Cake Note</p>
                      <p className="text-xs text-[#292321] mt-0.5">{selectedOrder.orderNotes}</p>
                    </div>
                  )}
                </div>

                {/* Line Items Snapshot */}
                <div className="space-y-2">
                  <h3 className="font-serif text-base font-medium text-[#292321]">
                    Ordered Cakes
                  </h3>
                  <div className="border border-[#EDE3DC] rounded-xl divide-y divide-[#EDE3DC]">
                    {selectedOrder.items.map((item) => (
                      <div key={item.id} className="p-3.5 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium text-[#292321]">{item.productName}</p>
                          <p className="text-xs text-[#8A7770]">
                            {item.size} · {item.flavour} · {item.eggType} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-medium text-[#292321] tabular-nums">
                          {formatBDT(item.lineTotalBdt)}
                        </span>
                      </div>
                    ))}
                    <div className="p-3.5 bg-[#FFF9F3] space-y-1 text-xs text-[#633D3D]">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span className="tabular-nums">{formatBDT(selectedOrder.subtotalBdt)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Delivery Charge</span>
                        <span className="tabular-nums">
                          {formatBDT(selectedOrder.deliveryChargeBdt)}
                        </span>
                      </div>
                      {selectedOrder.discountBdt > 0 && (
                        <div className="flex justify-between text-[#C98F94]">
                          <span>Discount ({selectedOrder.couponCode})</span>
                          <span className="tabular-nums">
                            -{formatBDT(selectedOrder.discountBdt)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm font-semibold text-[#292321] pt-1 border-t border-[#EDE3DC]">
                        <span>Total</span>
                        <span className="tabular-nums">{formatBDT(selectedOrder.totalBdt)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status Transition Form */}
                <form
                  onSubmit={handleUpdateStatus}
                  className="p-4 rounded-xl border border-[#EDE3DC] bg-[#FFF9F3] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-medium text-[#292321]">
                      Update Order Status
                    </h3>
                    <OrderStatusBadge status={selectedOrder.orderStatus} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#292321] mb-1">
                        Next Status
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg"
                      >
                        <option value={selectedOrder.orderStatus}>
                          Keep {selectedOrder.orderStatus}
                        </option>
                        {selectedOrder.allowedNextStatuses.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#292321] mb-1">
                        Timeline Note (optional)
                      </label>
                      <input
                        type="text"
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        placeholder="e.g. Baker assigned, frosting complete"
                        className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#292321] mb-1">
                      Internal Kitchen Notes
                    </label>
                    <textarea
                      rows={2}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingStatus}
                    className="px-4 py-2 text-xs font-medium bg-[#292321] text-[#FFF9F3] rounded-lg hover:bg-[#633D3D] disabled:opacity-60"
                  >
                    {savingStatus ? 'Updating...' : 'Save Order Status'}
                  </button>
                </form>

                {/* Manual Payment Verification Form */}
                <form
                  onSubmit={handleVerifyPayment}
                  className="p-4 rounded-xl border border-[#EDE3DC] bg-[#FFFFFF] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-medium text-[#292321]">
                      Payment Verification ({selectedOrder.paymentMethod})
                    </h3>
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#F7EFE8] border border-[#EDE3DC] text-[#633D3D]">
                      {selectedOrder.paymentStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#292321] mb-1">
                        Payment Status
                      </label>
                      <select
                        value={nextPaymentStatus}
                        onChange={(e) => setNextPaymentStatus(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                      >
                        {PAYMENT_STATUS_OPTIONS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#292321] mb-1">
                        Transaction Ref (TrxID)
                      </label>
                      <input
                        type="text"
                        value={txReference}
                        onChange={(e) => setTxReference(e.target.value)}
                        placeholder="e.g. BKASH9X8A2"
                        className="w-full px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#292321] mb-1">
                        Sender Mobile
                      </label>
                      <input
                        type="text"
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#292321] mb-1">
                      Verification Note
                    </label>
                    <input
                      type="text"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      placeholder="Verified in merchant statement..."
                      className="w-full px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingPayment}
                    className="px-4 py-2 text-xs font-medium bg-[#633D3D] text-[#FFF9F3] rounded-lg hover:bg-[#292321] disabled:opacity-60"
                  >
                    {savingPayment ? 'Recording...' : 'Record Payment Verification'}
                  </button>
                </form>

                {/* Status Timeline */}
                {selectedOrder.statusHistory.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-serif text-base font-medium text-[#292321]">
                      Status History
                    </h3>
                    <ul className="space-y-2 text-xs">
                      {selectedOrder.statusHistory.map((h) => (
                        <li
                          key={h.id}
                          className="p-3 rounded-lg bg-[#FFF9F3] border border-[#EDE3DC] flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-medium text-[#292321]">
                              {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : h.newStatus}
                            </p>
                            {h.note && <p className="text-[#8A7770] mt-0.5">{h.note}</p>}
                          </div>
                          <span className="text-[#8A7770] tabular-nums shrink-0">
                            {new Date(h.createdAt).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
