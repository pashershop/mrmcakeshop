import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check, Clock, Loader2, PackageCheck, Search, Truck } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { SeoHead } from '@/src/components/common/SeoHead';
import { DEMO_ORDERS } from '@/src/data/orders';
import { ApiClientError } from '@/src/lib/api/client';
import { PublicTrackedOrder, trackPublicOrder } from '@/src/lib/api/orders';
import { formatBDT } from '@/src/lib/format';
import { OrderRecord, OrderStatus } from '@/src/types';

const STATUS_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
];

function demoToTracked(order: OrderRecord): PublicTrackedOrder {
  return {
    orderNumber: order.orderId,
    customerName: order.customerName,
    district: order.district,
    area: order.area,
    deliveryDate: order.deliveryDate,
    deliveryTime: order.deliveryTimeSlot,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.status === 'Delivered' ? 'Paid' : 'Unpaid',
    orderStatus: order.status,
    subtotalBdt: order.subtotal,
    deliveryChargeBdt: order.deliveryCharge,
    discountBdt: 0,
    totalBdt: order.totalAmount,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      productName: item.productName,
      size: item.size,
      flavour: item.flavour,
      eggType: item.eggOption,
      unitPriceBdt: item.unitPrice,
      quantity: item.quantity,
      lineTotalBdt: item.unitPrice * item.quantity,
    })),
    history: [
      {
        status: order.status,
        note: 'Sample preview order status',
        createdAt: order.createdAt,
      },
    ],
  };
}

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const initialOrderNumber = searchParams.get('orderNumber') || '';
  const initialPhone = searchParams.get('phone') || '';

  const [orderIdInput, setOrderIdInput] = useState(initialOrderNumber);
  const [mobileInput, setMobileInput] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isOfflinePreview, setIsOfflinePreview] = useState(false);
  const [matchedOrder, setMatchedOrder] = useState<PublicTrackedOrder | null>(null);

  const performLookup = useCallback(async (orderNumberRaw: string, phoneRaw: string) => {
    const idTrimmed = orderNumberRaw.trim().toUpperCase();
    const phoneTrimmed = phoneRaw.replace(/[\s-]/g, '');

    if (!idTrimmed || !phoneTrimmed) {
      setError('Please enter both your Order Number and Mobile Number.');
      setMatchedOrder(null);
      return;
    }

    setLoading(true);
    setError('');
    setIsOfflinePreview(false);

    try {
      const liveOrder = await trackPublicOrder(idTrimmed, phoneTrimmed);
      setMatchedOrder(liveOrder);
    } catch (err) {
      if (err instanceof ApiClientError && err.isNetworkError) {
        if (import.meta.env.DEV) {
          setIsOfflinePreview(true);
          const fallback = DEMO_ORDERS.find(
            (o) =>
              o.orderId.toUpperCase() === idTrimmed &&
              o.mobileNumber.replace(/[\s-]/g, '') === phoneTrimmed
          );
          if (fallback) {
            setMatchedOrder(demoToTracked(fallback));
            return;
          }
        }
        setMatchedOrder(null);
        setError(
          'Unable to reach our order tracking service right now. Please try again in a moment.'
        );
      } else {
        setMatchedOrder(null);
        setError(
          err instanceof Error
            ? err.message
            : 'No order matched that Order Number and mobile number.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderNumber && initialPhone) {
      void performLookup(initialOrderNumber, initialPhone);
    }
  }, [initialOrderNumber, initialPhone, performLookup]);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderIdInput, mobileInput);
  };

  const applySample = (order: OrderRecord) => {
    setOrderIdInput(order.orderId);
    setMobileInput(order.mobileNumber);
    setError('');
    setMatchedOrder(demoToTracked(order));
  };

  const isCancelled = matchedOrder?.orderStatus === 'Cancelled';
  const activeStepIndex = matchedOrder
    ? STATUS_STEPS.indexOf(matchedOrder.orderStatus as OrderStatus)
    : -1;

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title="Track Your Order — Maison Cake"
        description="Track your Maison Cake preparation and delivery status using your Order Number and mobile number."
        canonicalPath="/track-order"
        noIndex
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Order Status
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D]">
            Track Your Cake Order
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8A7770]">
            Enter your Order Number (e.g. MC-2026-1042) and the mobile number used at checkout
            to view real-time kitchen preparation and delivery updates.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <form
          onSubmit={handleTrack}
          className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="track-order-number"
                className="block text-sm font-medium text-[#292321] mb-1.5"
              >
                Order Number
              </label>
              <input
                id="track-order-number"
                type="text"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                placeholder="e.g. MC-2026-1042"
                className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
            </div>

            <div>
              <label
                htmlFor="track-mobile-number"
                className="block text-sm font-medium text-[#292321] mb-1.5"
              >
                Customer Mobile Number
              </label>
              <input
                id="track-mobile-number"
                type="tel"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] disabled:opacity-60 transition-colors"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>{loading ? 'Searching...' : 'Track Order'}</span>
            </button>

            {import.meta.env.DEV && isOfflinePreview && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#8A7770]">Preview samples:</span>
                {DEMO_ORDERS.slice(0, 3).map((sample) => (
                  <button
                    key={sample.orderId}
                    type="button"
                    onClick={() => applySample(sample)}
                    className="px-2.5 py-1 rounded bg-[#F7EFE8] text-[#633D3D] hover:bg-[#E8BFC2]/40 transition-colors tabular-nums"
                  >
                    {sample.orderId} ({sample.status})
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="text-sm text-[#633D3D] font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}
        </form>

        {matchedOrder && (
          <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EDE3DC]">
              <div>
                <p className="text-xs text-[#8A7770]">
                  Order Placed · {matchedOrder.createdAt.slice(0, 10)}
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#292321] tabular-nums mt-0.5">
                  {matchedOrder.orderNumber}
                </h2>
                <p className="text-sm text-[#633D3D] mt-1">
                  {matchedOrder.customerName} · {matchedOrder.area}, {matchedOrder.district}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-[#8A7770]">Scheduled Delivery</p>
                <p className="text-sm font-medium text-[#292321] tabular-nums">
                  {matchedOrder.deliveryDate} · {matchedOrder.deliveryTime}
                </p>
                <p className="text-sm font-semibold text-[#633D3D] tabular-nums mt-1">
                  Total: {formatBDT(matchedOrder.totalBdt)} ({matchedOrder.paymentMethod} ·{' '}
                  {matchedOrder.paymentStatus})
                </p>
              </div>
            </div>

            {isCancelled ? (
              <div className="p-5 rounded-xl bg-[#FFF5F5] border border-[#E8BFC2] text-sm text-[#633D3D]">
                <p className="font-medium text-base mb-1">This order has been cancelled.</p>
                <p className="text-xs text-[#8A7770]">
                  Please contact our team if you have questions regarding this order.
                </p>
              </div>
            ) : (
              <div>
                <h3 className="font-serif text-lg font-medium text-[#292321] mb-6">
                  Preparation & Delivery Timeline
                </h3>
                <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {STATUS_STEPS.map((step, index) => {
                    const completed = index <= activeStepIndex;
                    const current = index === activeStepIndex;

                    return (
                      <li
                        key={step}
                        className={`p-4 rounded-xl border transition-colors ${
                          current
                            ? 'bg-[#F7EFE8] border-[#633D3D]'
                            : completed
                            ? 'bg-[#FFF9F3] border-[#E8BFC2]'
                            : 'bg-[#FFFFFF] border-[#EDE3DC] opacity-60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium shrink-0 ${
                              completed
                                ? 'bg-[#292321] text-[#FFF9F3]'
                                : 'bg-[#F7EFE8] text-[#8A7770] border border-[#EDE3DC]'
                            }`}
                          >
                            {completed ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <span>{index + 1}</span>
                            )}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-[#292321]">{step}</p>
                            <p className="text-xs text-[#8A7770]">
                              {current
                                ? 'Current stage'
                                : completed
                                ? 'Completed'
                                : 'Upcoming'}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            {/* Status History Log */}
            {matchedOrder.history.length > 0 && (
              <div className="pt-4 border-t border-[#EDE3DC]">
                <h3 className="font-serif text-lg font-medium text-[#292321] mb-3">
                  Activity Log
                </h3>
                <ul className="space-y-2 text-xs">
                  {matchedOrder.history.map((entry, idx) => (
                    <li
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-2 px-3 rounded-lg bg-[#FFF9F3] border border-[#EDE3DC]"
                    >
                      <div>
                        <span className="font-medium text-[#633D3D]">{entry.status}</span>
                        {entry.note && <span className="text-[#8A7770]"> — {entry.note}</span>}
                      </div>
                      <span className="text-[#8A7770] tabular-nums">
                        {entry.createdAt.slice(0, 16).replace('T', ' ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Items */}
            <div className="pt-4 border-t border-[#EDE3DC]">
              <h3 className="font-serif text-lg font-medium text-[#292321] mb-3">
                Order Items
              </h3>
              <ul className="space-y-2.5 text-sm">
                {matchedOrder.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between items-center py-2">
                    <div>
                      <span className="font-medium text-[#292321]">
                        {item.productName} × {item.quantity}
                      </span>
                      <span className="block text-xs text-[#8A7770]">
                        {item.size} · {item.flavour} · {item.eggType}
                      </span>
                    </div>
                    <span className="font-medium text-[#633D3D] tabular-nums">
                      {formatBDT(item.lineTotalBdt)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 pt-3 border-t border-[#EDE3DC] space-y-1.5 text-xs text-[#8A7770]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatBDT(matchedOrder.subtotalBdt)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span className="tabular-nums">
                    {matchedOrder.deliveryChargeBdt === 0
                      ? 'Complimentary'
                      : formatBDT(matchedOrder.deliveryChargeBdt)}
                  </span>
                </div>
                {matchedOrder.discountBdt > 0 && (
                  <div className="flex justify-between text-[#633D3D]">
                    <span>Discount</span>
                    <span className="tabular-nums">−{formatBDT(matchedOrder.discountBdt)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-[#EDE3DC] text-xs text-[#8A7770]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C98F94]" />
                <span>Baked fresh before dispatch</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5 text-[#C98F94]" />
                <span>Insulated gift packaging</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#C98F94]" />
                <span>Chilled Dhaka delivery</span>
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
