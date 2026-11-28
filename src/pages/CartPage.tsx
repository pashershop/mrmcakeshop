import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { SeoHead } from '@/src/components/common/SeoHead';
import { useCart } from '@/src/context/CartContext';
import { useStorefront } from '@/src/context/StorefrontContext';
import { formatBDT } from '@/src/lib/format';
import { CakeSizeLabel } from '@/src/types';

export function CartPage() {
  const { products, shopSettings } = useStorefront();
  const {
    items,
    subtotal,
    deliveryCharge,
    estimatedTotal,
    updateQuantity,
    updateItemSize,
    removeItem,
  } = useCart();

  const freeAbove = shopSettings.delivery_settings.free_above_bdt;

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title={`Shopping Bag — ${shopSettings.shop_name}`}
        description="Review your selected handcrafted cakes before checkout."
        canonicalPath="/cart"
        noIndex
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Your Selection
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D]">
            Shopping Bag
          </h1>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        {items.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-12 text-center max-w-2xl mx-auto">
            <ShoppingBag className="w-11 h-11 text-[#E8BFC2] mx-auto mb-4" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl text-[#633D3D] mb-2">
              Your shopping bag is currently empty
            </h2>
            <p className="text-sm text-[#8A7770] mb-7">
              Discover our signature layer cakes, Korean bento boxes, and handcrafted cupcakes.
            </p>
            <Link
              to="/cakes"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                const availableSizes = product?.sizes || [];

                return (
                  <div
                    key={item.id}
                    className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-5"
                  >
                    <Link
                      to={`/cake/${item.slug}`}
                      className="w-full sm:w-28 aspect-[4/3] sm:aspect-square rounded-lg overflow-hidden bg-[#F7EFE8] shrink-0"
                    >
                      <SafeImage
                        src={item.image.url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Link
                            to={`/cake/${item.slug}`}
                            className="font-serif text-lg font-medium text-[#292321] hover:text-[#633D3D]"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-[#8A7770] mt-1">
                            {item.flavour} · {item.eggOption}
                          </p>
                        </div>

                        <div className="text-right tabular-nums shrink-0">
                          <p className="text-base font-semibold text-[#633D3D]">
                            {formatBDT(item.unitPrice * item.quantity)}
                          </p>
                          <p className="text-xs text-[#8A7770]">
                            {formatBDT(item.unitPrice)} each
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EDE3DC]/70">
                        <div className="flex flex-wrap items-center gap-4">
                          {/* Size Selector */}
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`size-${item.id}`}
                              className="text-xs text-[#8A7770]"
                            >
                              Size:
                            </label>
                            <select
                              id={`size-${item.id}`}
                              value={item.size}
                              onChange={(e) =>
                                updateItemSize(item.id, e.target.value as CakeSizeLabel)
                              }
                              className="px-2.5 py-1.5 text-xs font-medium bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-[#292321] focus:outline-none focus:border-[#633D3D]"
                            >
                              {availableSizes.map((s) => (
                                <option key={s.size} value={s.size}>
                                  {s.size} ({formatBDT(s.price)})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Quantity Stepper */}
                          <div className="inline-flex items-center border border-[#EDE3DC] rounded-md bg-[#FFF9F3]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="inline-flex items-center gap-1.5 text-xs text-[#8A7770] hover:text-[#633D3D] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <Link
                  to="/cakes"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#633D3D] hover:text-[#292321]"
                >
                  <span>Continue Shopping</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Summary */}
            <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
              <h2 className="font-serif text-xl font-medium text-[#292321]">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm border-b border-[#EDE3DC] pb-4">
                <div className="flex justify-between">
                  <span className="text-[#8A7770]">Subtotal</span>
                  <span className="font-medium text-[#292321] tabular-nums">
                    {formatBDT(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8A7770]">Delivery Charge (Dhaka Estimate)</span>
                  <span className="font-medium text-[#292321] tabular-nums">
                    {deliveryCharge === 0 ? 'Complimentary' : formatBDT(deliveryCharge)}
                  </span>
                </div>
                {freeAbove > 0 && subtotal < freeAbove && (
                  <p className="text-xs text-[#8A7770]">
                    Add {formatBDT(freeAbove - subtotal)} more
                    for complimentary Dhaka delivery.
                  </p>
                )}
              </div>

              <div className="flex justify-between items-baseline">
                <span className="text-base font-medium text-[#292321]">Estimated Total</span>
                <span className="text-xl font-semibold text-[#633D3D] tabular-nums">
                  {formatBDT(estimatedTotal)}
                </span>
              </div>

              <Link
                to="/checkout"
                className="w-full py-3.5 px-6 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
