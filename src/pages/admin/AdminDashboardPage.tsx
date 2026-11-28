import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CakeSlice,
  CheckCircle2,
  Clock,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { OrderStatusBadge } from '@/src/components/admin/OrderStatusBadge';
import { ApiClientError } from '@/src/lib/api/client';
import { ApiDashboardOverview, fetchAdminDashboard } from '@/src/lib/api/settings';
import { formatBDT } from '@/src/lib/format';
import { OrderStatus } from '@/src/types';

type DateRangeOption = '7d' | '30d' | 'all';

export function AdminDashboardPage() {
  const [range, setRange] = useState<DateRangeOption>('30d');
  const [overview, setOverview] = useState<ApiDashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const data = await fetchAdminDashboard(range);
        if (active) {
          setOverview(data);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load dashboard overview.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [range]);

  const metrics = overview?.metrics;

  const summaryCards = [
    {
      label: 'Total Orders',
      value: metrics ? String(metrics.totalOrders) : '—',
      subtext: `${metrics?.todaysOrders ?? 0} placed today`,
      icon: ShoppingBag,
    },
    {
      label: 'Delivered Revenue',
      value: metrics ? formatBDT(metrics.totalRevenueBdt) : '—',
      subtext: 'Delivered & Paid orders only',
      icon: TrendingUp,
    },
    {
      label: 'Order Pipeline',
      value: metrics
        ? `${metrics.pendingOrders} / ${metrics.confirmedOrders} / ${metrics.deliveredOrders}`
        : '—',
      subtext: 'Pending · Confirmed · Delivered',
      icon: Clock,
    },
    {
      label: 'Cake Catalog',
      value: metrics ? `${metrics.activeProducts} / ${metrics.totalProducts}` : '—',
      subtext: `${metrics?.activeCategories ?? 0} active categories`,
      icon: CakeSlice,
    },
  ];

  return (
    <AdminLayout title="Shop Dashboard">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#8A7770]">
            Real-time overview of orders, verified revenue, and bakery inquiries.
          </p>
          <div
            role="group"
            aria-label="Analytics timeframe"
            className="inline-flex rounded-lg border border-[#EDE3DC] bg-[#FFFFFF] p-1 self-start"
          >
            {(
              [
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: 'Last 30 Days' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  range === opt.id
                    ? 'bg-[#292321] text-[#FFF9F3]'
                    : 'text-[#633D3D] hover:bg-[#F7EFE8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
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

        {metrics && (metrics.pendingOrders > 0 || metrics.customRequests > 0) && (
          <div className="p-4 rounded-xl bg-[#F7EFE8] border border-[#C98F94]/50 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-[#292321]">
              <Sparkles className="w-4 h-4 text-[#633D3D] shrink-0" />
              <span>
                Action needed:{' '}
                <strong className="font-semibold tabular-nums">{metrics.pendingOrders}</strong>{' '}
                pending order(s) and{' '}
                <strong className="font-semibold tabular-nums">{metrics.customRequests}</strong>{' '}
                open custom cake request(s).
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/admin/orders"
                className="text-xs font-medium text-[#633D3D] hover:text-[#292321] underline underline-offset-4"
              >
                Review Orders
              </Link>
              <Link
                to="/admin/custom-requests"
                className="text-xs font-medium text-[#633D3D] hover:text-[#292321] underline underline-offset-4"
              >
                Custom Requests
              </Link>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-medium text-[#8A7770]">{card.label}</p>
                  <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#292321] mt-1 tabular-nums">
                    {loading ? '...' : card.value}
                  </p>
                  <p className="text-xs text-[#8A7770] mt-1">{card.subtext}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#F7EFE8] border border-[#EDE3DC] flex items-center justify-center text-[#633D3D] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Recent Orders Table */}
          <div className="xl:col-span-8 bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EDE3DC] flex items-center justify-between gap-4">
              <h2 className="font-serif text-lg font-medium text-[#292321]">
                Recent Orders
              </h2>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#633D3D] hover:text-[#292321]"
              >
                <span>Manage Orders</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-[#8A7770]">
                Loading dashboard metrics...
              </div>
            ) : !overview || overview.recentOrders.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#8A7770]">
                No orders placed yet. Customer orders submitted at checkout will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7EFE8]/70 text-xs text-[#8A7770] border-b border-[#EDE3DC]">
                    <tr>
                      <th className="px-6 py-3 font-medium">Order ID</th>
                      <th className="px-6 py-3 font-medium">Customer</th>
                      <th className="px-6 py-3 font-medium">Delivery</th>
                      <th className="px-6 py-3 font-medium">Payment</th>
                      <th className="px-6 py-3 font-medium">Total</th>
                      <th className="px-6 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE3DC]">
                    {overview.recentOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#FFF9F3]/70">
                        <td className="px-6 py-3.5 font-medium text-[#633D3D] tabular-nums whitespace-nowrap">
                          {order.orderNumber}
                        </td>
                        <td className="px-6 py-3.5">
                          <p className="font-medium text-[#292321]">{order.customerName}</p>
                          <p className="text-xs text-[#8A7770]">{order.area}</p>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-[#8A7770] tabular-nums whitespace-nowrap">
                          {order.deliveryDate}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-[#633D3D] whitespace-nowrap">
                          {order.paymentStatus}
                        </td>
                        <td className="px-6 py-3.5 font-medium text-[#292321] tabular-nums whitespace-nowrap">
                          {formatBDT(order.totalBdt)}
                        </td>
                        <td className="px-6 py-3.5">
                          <OrderStatusBadge status={order.orderStatus as OrderStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Bestselling Cakes */}
          <div className="xl:col-span-4 bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-medium text-[#292321]">
                Bestselling Cakes
              </h2>
              <Link
                to="/admin/products"
                className="text-xs font-medium text-[#633D3D] hover:text-[#292321]"
              >
                Catalog
              </Link>
            </div>

            {loading ? (
              <p className="text-xs text-[#8A7770]">Loading sales summary...</p>
            ) : !overview || overview.bestsellers.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#8A7770] space-y-2">
                <CheckCircle2 className="w-5 h-5 mx-auto text-[#C98F94]" />
                <p>No cake order volume recorded in this timeframe yet.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {overview.bestsellers.map((cake) => (
                  <li
                    key={cake.name}
                    className="flex items-center justify-between gap-3 py-2 border-b border-[#EDE3DC] last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#292321] truncate">
                        {cake.name}
                      </p>
                      <p className="text-xs text-[#8A7770] tabular-nums">
                        {cake.unitsSold} unit(s) ordered
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#633D3D] tabular-nums shrink-0">
                      {formatBDT(cake.revenueBdt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
