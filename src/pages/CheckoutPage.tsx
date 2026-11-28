import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, Tag, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/src/components/common/SeoHead';
import { BRAND_CONFIG } from '@/src/config/brand';
import { useCart } from '@/src/context/CartContext';
import { useStorefront } from '@/src/context/StorefrontContext';
import { ApiClientError } from '@/src/lib/api/client';
import { createPublicOrder, validatePublicCoupon } from '@/src/lib/api/orders';
import { formatBDT, validateBangladeshPhone } from '@/src/lib/format';
import { PaymentMethod } from '@/src/types';

interface CheckoutErrors {
  fullName?: string;
  mobileNumber?: string;
  area?: string;
  fullAddress?: string;
  deliveryDate?: string;
  paymentReference?: string;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { shopSettings } = useStorefront();

  const availablePaymentMethods = useMemo(() => {
    const list: Array<{ id: PaymentMethod; label: string; description: string; number?: string }> = [];
    if (shopSettings.payment_settings.cash_on_delivery) {
      list.push({
        id: 'Cash on Delivery',
        label: 'Cash on Delivery',
        description: 'Pay in cash when your handcrafted cake arrives at your doorstep.',
      });
    }
    if (shopSettings.payment_settings.bkash) {
      list.push({
        id: 'bKash',
        label: 'bKash',
        description: shopSettings.payment_settings.bkash_number
          ? `Send money to ${shopSettings.payment_settings.bkash_number} and share your TrxID below.`
          : 'Mobile payment via bKash (enter TrxID below if already paid).',
        number: shopSettings.payment_settings.bkash_number,
      });
    }
    if (shopSettings.payment_settings.nagad) {
      list.push({
        id: 'Nagad',
        label: 'Nagad',
        description: shopSettings.payment_settings.nagad_number
          ? `Send money to ${shopSettings.payment_settings.nagad_number} and share your TrxID below.`
          : 'Mobile payment via Nagad (enter TrxID below if already paid).',
        number: shopSettings.payment_settings.nagad_number,
      });
    }
    if (list.length === 0) {
      list.push({
        id: 'Cash on Delivery',
        label: 'Cash on Delivery',
        description: 'Pay in cash when your handcrafted cake arrives.',
      });
    }
    return list;
  }, [shopSettings]);

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState(BRAND_CONFIG.delivery.districts[0]);
  const [area, setArea] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTime, setDeliveryTime] = useState(BRAND_CONFIG.delivery.timeSlots[1]);
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    availablePaymentMethods[0]?.id ?? 'Cash on Delivery'
  );
  const [senderNumber, setSenderNumber] = useState('');
  const [paymentReference, setPaymentReference] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountBdt: number;
  } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    phone: string;
    customerName: string;
    paymentMethod: string;
    paymentStatus: string;
    deliveryDate: string;
    deliveryTime: string;
    subtotalBdt: number;
    deliveryChargeBdt: number;
    discountBdt: number;
    totalBdt: number;
  } | null>(null);

  const acceptingOrders = shopSettings.delivery_settings.accepting_orders !== false;
  const minimumOrderBdt = shopSettings.delivery_settings.minimum_order_bdt ?? 0;
  const insideFee =
    shopSettings.delivery_settings.inside_delivery_charge_bdt ??
    shopSettings.delivery_settings.standard_fee_bdt ??
    120;
  const outsideFee = shopSettings.delivery_settings.outside_delivery_charge_bdt ?? 250;
  const freeAbove = shopSettings.delivery_settings.free_above_bdt ?? 0;

  const isInsideDhaka = district.trim().toLowerCase() === 'dhaka';
  const deliveryCharge =
    items.length === 0
      ? 0
      : freeAbove > 0 && subtotal >= freeAbove
      ? 0
      : isInsideDhaka
      ? insideFee
      : outsideFee;

  const discountBdt = appliedCoupon?.discountBdt ?? 0;
  const finalTotal = Math.max(0, subtotal + deliveryCharge - discountBdt);

  const handleApplyCoupon = async () => {
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    setApplyingCoupon(true);
    try {
      const result = await validatePublicCoupon(code, subtotal);
      setAppliedCoupon({
        code: result.code,
        discountBdt: result.discountBdt,
      });
      setCouponInput(result.code);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(
        err instanceof Error ? err.message : 'Unable to apply this coupon code.'
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!acceptingOrders) {
      setSubmitError('Orders are currently paused by the shop. Please try again later.');
      return;
    }

    if (minimumOrderBdt > 0 && subtotal < minimumOrderBdt) {
      setSubmitError(`Minimum order subtotal is ${formatBDT(minimumOrderBdt)}.`);
      return;
    }

    const nextErrors: CheckoutErrors = {};
    if (!fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (!mobileNumber.trim() || !validateBangladeshPhone(mobileNumber)) {
      nextErrors.mobileNumber = 'Enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).';
    }
    if (!area.trim()) {
      nextErrors.area = 'Please enter your delivery area (e.g. Banani, Dhanmondi).';
    }
    if (!fullAddress.trim() || fullAddress.trim().length < 8) {
      nextErrors.fullAddress = 'Please provide your house, road, and flat details.';
    }
    if (!deliveryDate) {
      nextErrors.deliveryDate = 'Please choose a delivery date.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const order = await createPublicOrder({
        full_name: fullName.trim(),
        phone: mobileNumber.trim(),
        email: email.trim() || undefined,
        delivery_address: fullAddress.trim(),
        district,
        area: area.trim(),
        delivery_date: deliveryDate,
        delivery_time: deliveryTime,
        payment_method: paymentMethod,
        payment_reference: paymentReference.trim() || undefined,
        sender_number: senderNumber.trim() || undefined,
        coupon_code: appliedCoupon?.code || undefined,
        order_notes: orderNotes.trim() || undefined,
        idempotency_key: idempotencyKeyRef.current,
        items: items.map((item) => ({
          product_id: item.productId,
          size: item.size,
          flavour: item.flavour,
          egg_type: item.eggOption,
          quantity: item.quantity,
        })),
      });

      setConfirmedOrder({
        orderNumber: order.orderNumber,
        phone: mobileNumber.trim(),
        customerName: fullName.trim(),
        paymentMethod: order.paymentMethod || paymentMethod,
        paymentStatus: order.paymentStatus,
        deliveryDate: order.deliveryDate || deliveryDate,
        deliveryTime: order.deliveryTime || deliveryTime,
        subtotalBdt: order.subtotalBdt,
        deliveryChargeBdt: order.deliveryChargeBdt,
        discountBdt: order.discountBdt,
        totalBdt: order.totalBdt,
      });

      idempotencyKeyRef.current = createIdempotencyKey();
      clearCart();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiClientError && err.isNetworkError) {
        setSubmitError(
          'Unable to reach our checkout service right now. Please check your connection and try again.'
        );
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Unable to place your order.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const trackUrl = `/track-order?orderNumber=${encodeURIComponent(
      confirmedOrder.orderNumber
    )}&phone=${encodeURIComponent(confirmedOrder.phone)}`;

    return (
      <div className="bg-[#FFF9F3] min-h-[70vh] py-14 px-4 sm:px-6">
        <SeoHead
          title={`Order Confirmed — ${shopSettings.shop_name}`}
          description="Your Maison Cake order confirmation details."
          canonicalPath="/checkout"
          noIndex
        />
        <div className="max-w-2xl mx-auto bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-8 sm:p-12 text-center">
          <CheckCircle2 className="w-12 h-12 text-[#C98F94] mx-auto mb-4" strokeWidth={1.5} />
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#8A7770] mb-2">
            Order Received · Maison Cake
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D]">
            Thank You for Your Order
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8A7770] leading-relaxed">
            Thank you, <span className="text-[#292321] font-medium">{confirmedOrder.customerName}</span>.
            Your order has been registered in our kitchen queue. Save your order number below to
            follow preparation and delivery updates anytime.
          </p>

          <div className="mt-8 bg-[#F7EFE8] border border-[#EDE3DC] rounded-xl p-6 text-left space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#8A7770]">Order Number</span>
              <span className="font-semibold text-[#633D3D] tabular-nums">
                {confirmedOrder.orderNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8A7770]">Payment Method</span>
              <span className="font-medium text-[#292321]">
                {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8A7770]">Scheduled Delivery</span>
              <span className="font-medium text-[#292321] tabular-nums">
                {confirmedOrder.deliveryDate} · {confirmedOrder.deliveryTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8A7770]">Subtotal</span>
              <span className="tabular-nums">{formatBDT(confirmedOrder.subtotalBdt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8A7770]">Delivery</span>
              <span className="tabular-nums">
                {confirmedOrder.deliveryChargeBdt === 0
                  ? 'Complimentary'
                  : formatBDT(confirmedOrder.deliveryChargeBdt)}
              </span>
            </div>
            {confirmedOrder.discountBdt > 0 && (
              <div className="flex justify-between text-[#633D3D]">
                <span>Discount</span>
                <span className="tabular-nums">−{formatBDT(confirmedOrder.discountBdt)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-[#EDE3DC]">
              <span className="font-medium text-[#292321]">Total Amount</span>
              <span className="font-semibold text-[#633D3D] tabular-nums">
                {formatBDT(confirmedOrder.totalBdt)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to={trackUrl}
              className="px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
            >
              Track This Order
            </Link>
            <Link
              to="/cakes"
              className="px-6 py-3 border border-[#EDE3DC] text-[#633D3D] text-sm font-medium rounded-lg hover:bg-[#F7EFE8] transition-colors"
            >
              Continue Browsing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title={`Checkout — ${shopSettings.shop_name}`}
        description="Complete delivery and payment details for your handcrafted cake order."
        canonicalPath="/checkout"
        noIndex
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Checkout
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D]">
            Delivery & Payment Details
          </h1>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        {!acceptingOrders && (
          <div className="mb-8 p-4 rounded-xl bg-[#FFF5F5] border border-[#E8BFC2] flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-[#633D3D] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#633D3D]">
              Online ordering is currently paused while we complete scheduled baking batches.
              Please contact us on WhatsApp at {shopSettings.whatsapp_number} for urgent assistance.
            </p>
          </div>
        )}

        {submitError && (
          <div className="mb-8 p-4 rounded-xl bg-[#FFF5F5] border border-[#E8BFC2] flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-[#633D3D] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#633D3D]">{submitError}</p>
          </div>
        )}

        {items.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-10 text-center max-w-xl mx-auto">
            <h2 className="font-serif text-2xl text-[#633D3D] mb-2">No items in your bag</h2>
            <p className="text-sm text-[#8A7770] mb-6">
              Please add at least one cake to your shopping bag before checking out.
            </p>
            <Link
              to="/cakes"
              className="inline-block px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
            >
              Explore Our Cakes
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
          >
            {/* Customer & Delivery Form */}
            <div className="lg:col-span-7 space-y-8">
              <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6 sm:p-8 space-y-5">
                <h2 className="font-serif text-xl font-medium text-[#292321]">
                  1. Customer Information
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="checkout-full-name"
                      className="block text-sm font-medium text-[#292321] mb-1.5"
                    >
                      Full Name *
                    </label>
                    <input
                      id="checkout-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Recipient or sender name"
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-[#633D3D]">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-mobile"
                      className="block text-sm font-medium text-[#292321] mb-1.5"
                    >
                      Mobile Number *
                    </label>
                    <input
                      id="checkout-mobile"
                      type="tel"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                    />
                    {errors.mobileNumber && (
                      <p className="mt-1 text-xs text-[#633D3D]">{errors.mobileNumber}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1.5">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6 sm:p-8 space-y-5">
                <h2 className="font-serif text-xl font-medium text-[#292321]">
                  2. Delivery Address & Schedule
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-[#292321] mb-1.5">
                      District
                    </label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                    >
                      {BRAND_CONFIG.delivery.districts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#292321] mb-1.5">
                      Area / Neighbourhood *
                    </label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      list="delivery-area-suggestions"
                      placeholder="e.g. Banani, Gulshan, Dhanmondi"
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                    />
                    <datalist id="delivery-area-suggestions">
                      {shopSettings.delivery_settings.delivery_areas.map((a) => (
                        <option key={a} value={a} />
                      ))}
                    </datalist>
                    {errors.area && (
                      <p className="mt-1 text-xs text-[#633D3D]">{errors.area}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1.5">
                    Full Street Address *
                  </label>
                  <input
                    type="text"
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    placeholder="House no, road no, apartment / floor"
                    className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                  {errors.fullAddress && (
                    <p className="mt-1 text-xs text-[#633D3D]">{errors.fullAddress}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-[#292321] mb-1.5">
                      Delivery Date *
                    </label>
                    <input
                      type="date"
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                    />
                    {errors.deliveryDate && (
                      <p className="mt-1 text-xs text-[#633D3D]">{errors.deliveryDate}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#292321] mb-1.5">
                      Preferred Delivery Time
                    </label>
                    <select
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                    >
                      {BRAND_CONFIG.delivery.timeSlots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#292321] mb-1.5">
                    Order Notes / Cake Inscription (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Short message to pipe on the cake or delivery instructions..."
                    className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6 sm:p-8 space-y-4">
                <h2 className="font-serif text-xl font-medium text-[#292321]">
                  3. Payment Method
                </h2>
                <div className="space-y-3">
                  {availablePaymentMethods.map((method) => {
                    const selected = paymentMethod === method.id;
                    return (
                      <label
                        key={method.id}
                        className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#F7EFE8] border-[#633D3D]'
                            : 'bg-[#FFF9F3] border-[#EDE3DC] hover:border-[#633D3D]/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.id}
                          checked={selected}
                          onChange={() => setPaymentMethod(method.id)}
                          className="mt-1 accent-[#633D3D]"
                        />
                        <div className="flex-1">
                          <span className="block text-sm font-medium text-[#292321]">
                            {method.label}
                          </span>
                          <span className="block text-xs text-[#8A7770] mt-0.5">
                            {method.description}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {paymentMethod !== 'Cash on Delivery' && (
                  <div className="mt-4 p-4 rounded-xl bg-[#F7EFE8] border border-[#EDE3DC] space-y-4">
                    {shopSettings.payment_instructions && (
                      <p className="text-xs text-[#633D3D] leading-relaxed">
                        {shopSettings.payment_instructions}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#292321] mb-1">
                          Sender Mobile Number
                        </label>
                        <input
                          type="tel"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#292321] mb-1">
                          {paymentMethod} Transaction ID (TrxID)
                        </label>
                        <input
                          type="text"
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="e.g. BK94J281XQ"
                          className="w-full px-3.5 py-2 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
              <h2 className="font-serif text-xl font-medium text-[#292321]">
                Order Summary
              </h2>

              <ul className="divide-y divide-[#EDE3DC]">
                {items.map((item) => (
                  <li key={item.id} className="py-3.5 flex justify-between gap-4 text-sm">
                    <div>
                      <p className="font-medium text-[#292321]">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-xs text-[#8A7770] mt-0.5">
                        {item.size} · {item.flavour} · {item.eggOption}
                      </p>
                    </div>
                    <span className="font-medium text-[#292321] tabular-nums shrink-0">
                      {formatBDT(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Coupon Box */}
              <div className="pt-3 border-t border-[#EDE3DC]">
                <label className="block text-xs font-medium text-[#633D3D] mb-1.5">
                  Promo / Coupon Code
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#F7EFE8] border border-[#E8BFC2] rounded-lg text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#633D3D]">
                      <Tag className="w-3.5 h-3.5 text-[#C98F94]" />
                      <span>
                        {appliedCoupon.code} applied (−{formatBDT(appliedCoupon.discountBdt)})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-[#8A7770] hover:text-[#292321]"
                      aria-label="Remove coupon"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter code"
                      className="flex-1 px-3.5 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D] uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={applyingCoupon}
                      className="px-4 py-2 bg-[#F7EFE8] border border-[#EDE3DC] text-xs font-medium text-[#633D3D] rounded-lg hover:bg-[#EDE3DC] disabled:opacity-60 transition-colors"
                    >
                      {applyingCoupon ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                )}
                {couponError && <p className="mt-1.5 text-xs text-[#633D3D]">{couponError}</p>}
              </div>

              <div className="pt-4 border-t border-[#EDE3DC] space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#8A7770]">Subtotal</span>
                  <span className="font-medium tabular-nums">{formatBDT(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8A7770]">
                    Delivery ({isInsideDhaka ? 'Inside Dhaka' : 'Outside Dhaka'})
                  </span>
                  <span className="font-medium tabular-nums">
                    {deliveryCharge === 0 ? 'Complimentary' : formatBDT(deliveryCharge)}
                  </span>
                </div>
                {discountBdt > 0 && (
                  <div className="flex justify-between text-[#633D3D]">
                    <span>Coupon Discount</span>
                    <span className="font-medium tabular-nums">−{formatBDT(discountBdt)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline pt-3 border-t border-[#EDE3DC]">
                  <span className="text-base font-medium text-[#292321]">Total Amount</span>
                  <span className="text-xl font-semibold text-[#633D3D] tabular-nums">
                    {formatBDT(finalTotal)}
                  </span>
                </div>
              </div>

              {minimumOrderBdt > 0 && subtotal < minimumOrderBdt && (
                <p className="text-xs text-[#633D3D] bg-[#FFF5F5] border border-[#E8BFC2] rounded-lg p-3">
                  Minimum order subtotal is {formatBDT(minimumOrderBdt)}. Please add{' '}
                  {formatBDT(minimumOrderBdt - subtotal)} more to place your order.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !acceptingOrders}
                className="w-full py-3.5 px-6 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Confirming Order...' : 'Place Order'}</span>
              </button>

              <p className="text-xs text-[#8A7770] flex items-center gap-1.5 justify-center">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C98F94]" />
                <span>Order totals are verified securely upon submission.</span>
              </p>
            </aside>
          </form>
        )}
      </section>
    </div>
  );
}
