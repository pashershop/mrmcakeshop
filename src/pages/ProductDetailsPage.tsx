import { Check, ChevronRight, Heart, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { SeoHead } from '@/src/components/common/SeoHead';
import { ProductCard } from '@/src/components/products/ProductCard';
import { useCart } from '@/src/context/CartContext';
import { useStorefront } from '@/src/context/StorefrontContext';
import { useWishlist } from '@/src/context/WishlistContext';
import { ApiProduct, fetchPublicProductBySlug } from '@/src/lib/api/products';
import { formatBDT } from '@/src/lib/format';
import { mapApiProductToProduct } from '@/src/lib/storefrontData';
import { CakeSizeLabel, EggOption, Product } from '@/src/types';

export function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { products, apiProducts, shopSettings } = useStorefront();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const fallbackProduct = products.find((p) => p.slug === slug);
  const matchingApiFromCtx = apiProducts.find((p) => p.slug === slug);

  const [fetchedApiProduct, setFetchedApiProduct] = useState<ApiProduct | null>(
    matchingApiFromCtx ?? null
  );
  const [fetchedProduct, setFetchedProduct] = useState<Product | undefined>(fallbackProduct);
  const [loading, setLoading] = useState(!fallbackProduct);

  useEffect(() => {
    let active = true;
    if (!slug) return;
    setLoading(!fallbackProduct);

    fetchPublicProductBySlug(slug)
      .then((apiProd) => {
        if (!active) return;
        setFetchedApiProduct(apiProd);
        setFetchedProduct(mapApiProductToProduct(apiProd));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setFetchedApiProduct(matchingApiFromCtx ?? null);
        setFetchedProduct(fallbackProduct);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, fallbackProduct, matchingApiFromCtx]);

  const product = fetchedProduct || fallbackProduct;

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<CakeSizeLabel>('1 lb');
  const [selectedFlavour, setSelectedFlavour] = useState('');
  const [selectedEgg, setSelectedEgg] = useState<EggOption>('With Egg');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedImageIdx(0);
      const defaultSize =
        product.sizes.find((s) => s.size === '1 lb')?.size || product.sizes[0].size;
      setSelectedSize(defaultSize);
      setSelectedFlavour(product.flavours[0]);
      setSelectedEgg(product.eggOptions[0]);
      setQuantity(1);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product?.id]);

  if (loading && !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-6 aspect-[4/3] rounded-2xl bg-[#F7EFE8]" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-8 w-2/3 bg-[#F7EFE8] rounded" />
            <div className="h-6 w-1/3 bg-[#F7EFE8] rounded" />
            <div className="h-24 w-full bg-[#F7EFE8] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#633D3D] mb-3">Cake Not Found</h1>
        <p className="text-sm text-[#8A7770] mb-6">
          The cake you are looking for may have moved or is no longer in our current menu.
        </p>
        <Link
          to="/cakes"
          className="inline-block px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
        >
          Browse All Cakes
        </Link>
      </div>
    );
  }

  const activeSizeOption =
    product.sizes.find((s) => s.size === selectedSize) || product.sizes[0];

  const exactVariant = fetchedApiProduct?.variants?.find(
    (v) =>
      v.isAvailable !== false &&
      v.size === activeSizeOption.size &&
      v.flavour === selectedFlavour &&
      v.eggType === selectedEgg
  );
  const currentPrice = exactVariant
    ? Math.max(0, (fetchedApiProduct?.basePrice ?? product.basePrice) + exactVariant.additionalPrice)
    : activeSizeOption.price;
  const currentOriginalPrice = activeSizeOption.originalPrice;
  const wishlisted = isWishlisted(product.id);

  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 3);

  const handleAddToCart = () => {
    addItem(product, activeSizeOption.size, selectedFlavour, selectedEgg, quantity, currentPrice);
  };

  const handleBuyNow = () => {
    addItem(product, activeSizeOption.size, selectedFlavour, selectedEgg, quantity, currentPrice);
    navigate('/checkout');
  };

  const siteOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const primaryImageUrl = product.images[0]?.url || '';
  const resolvedProductImage =
    primaryImageUrl.startsWith('http://') || primaryImageUrl.startsWith('https://')
      ? primaryImageUrl
      : siteOrigin && primaryImageUrl
        ? `${siteOrigin}${primaryImageUrl.startsWith('/') ? primaryImageUrl : `/${primaryImageUrl}`}`
        : primaryImageUrl;

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description,
    ...(resolvedProductImage ? { image: [resolvedProductImage] } : {}),
    category: product.categoryName,
    brand: {
      '@type': 'Brand',
      name: shopSettings.shop_name,
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: currentPrice,
      availability:
        fetchedApiProduct?.isAvailable === false
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
      ...(siteOrigin ? { url: `${siteOrigin}/cake/${product.slug}` } : {}),
    },
  };

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title={`${product.name} — ${shopSettings.shop_name} | Order in Dhaka`}
        description={
          product.shortDescription ||
          `${product.name} handcrafted to order by ${shopSettings.shop_name} in Bangladesh.`
        }
        canonicalPath={`/cake/${product.slug}`}
        ogType="product"
        image={primaryImageUrl}
        jsonLd={productSchema}
      />
      {/* Breadcrumb */}
      <div className="border-b border-[#EDE3DC] bg-[#F7EFE8]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center gap-2 text-xs text-[#8A7770]">
          <Link to="/" className="hover:text-[#292321]">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/cakes" className="hover:text-[#292321]">
            Our Cakes
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#292321] font-medium truncate">{product.name}</span>
        </div>
      </div>

      {/* Contiguous Purchase Module */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Gallery */}
          <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-24">
            <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={product.images[selectedImageIdx]?.url || product.images[0]?.url}
                alt={product.images[selectedImageIdx]?.alt || product.name}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    className={`aspect-[4/3] rounded-xl overflow-hidden bg-[#F7EFE8] border transition-all ${
                      selectedImageIdx === idx
                        ? 'border-[#633D3D] ring-1 ring-[#633D3D]'
                        : 'border-[#EDE3DC] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img.url}
                      alt={img.alt}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Options & Purchase */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#8A7770] mb-2">
                <span>{product.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#633D3D] font-medium">{product.availabilityText}</span>
              </div>

              <div className="flex items-start justify-between gap-4">
                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#292321] leading-tight">
                  {product.name}
                </h1>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="w-10 h-10 rounded-full border border-[#EDE3DC] bg-[#FFFFFF] flex items-center justify-center shrink-0 hover:border-[#633D3D] transition-colors"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      wishlisted ? 'fill-[#C98F94] text-[#C98F94]' : 'text-[#633D3D]'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-4 flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl sm:text-3xl font-semibold text-[#633D3D]">
                  {formatBDT(currentPrice)}
                </span>
                {currentOriginalPrice && (
                  <span className="text-base text-[#8A7770] line-through">
                    {formatBDT(currentOriginalPrice)}
                  </span>
                )}
                <span className="text-xs text-[#8A7770]">
                  ({activeSizeOption.size} · {activeSizeOption.servings})
                </span>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#8A7770] leading-relaxed">
              {product.description}
            </p>

            {/* Size Selector */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-sm font-medium text-[#292321]">Select Weight</span>
                <span className="text-xs text-[#8A7770]">{activeSizeOption.servings}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {product.sizes.map((option) => {
                  const active = option.size === activeSizeOption.size;
                  return (
                    <button
                      key={option.size}
                      type="button"
                      onClick={() => setSelectedSize(option.size)}
                      className={`py-2.5 px-3 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-[#292321] text-[#FFF9F3] border-[#292321]'
                          : 'bg-[#FFFFFF] text-[#292321] border-[#EDE3DC] hover:border-[#633D3D]'
                      }`}
                    >
                      <div className="text-sm font-medium whitespace-nowrap">{option.size}</div>
                      <div
                        className={`text-xs tabular-nums ${
                          active ? 'text-[#E8BFC2]' : 'text-[#8A7770]'
                        }`}
                      >
                        {formatBDT(option.price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flavour Selector */}
            <div>
              <span className="block text-sm font-medium text-[#292321] mb-2.5">
                Flavour Profile
              </span>
              <div className="flex flex-wrap gap-2">
                {product.flavours.map((flavour) => {
                  const active = flavour === selectedFlavour;
                  return (
                    <button
                      key={flavour}
                      type="button"
                      onClick={() => setSelectedFlavour(flavour)}
                      className={`px-4 py-2 rounded-lg border text-sm transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#F7EFE8] border-[#633D3D] text-[#292321] font-medium'
                          : 'bg-[#FFFFFF] border-[#EDE3DC] text-[#633D3D] hover:border-[#633D3D]/50'
                      }`}
                    >
                      {flavour}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Egg / Eggless Selector */}
            <div>
              <span className="block text-sm font-medium text-[#292321] mb-2.5">
                Dietary Preference
              </span>
              <div className="inline-flex p-1 bg-[#F7EFE8] border border-[#EDE3DC] rounded-lg">
                {product.eggOptions.map((option) => {
                  const active = option === selectedEgg;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedEgg(option)}
                      className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#FFFFFF] text-[#292321] font-medium shadow-xs'
                          : 'text-[#8A7770] hover:text-[#292321]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Action Buttons */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center border border-[#EDE3DC] bg-[#FFFFFF] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-11 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8] rounded-l-lg"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="w-10 h-11 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8] rounded-r-lg"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 py-3 px-6 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors whitespace-nowrap"
                >
                  Add to Cart · {formatBDT(currentPrice * quantity)}
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                className="w-full py-3 px-6 border border-[#633D3D] text-[#633D3D] text-sm font-medium rounded-lg hover:bg-[#F7EFE8] transition-colors"
              >
                Buy Now
              </button>
            </div>

            {/* Delivery & Product Details */}
            <div className="pt-6 border-t border-[#EDE3DC] space-y-4 text-sm">
              <div className="flex items-start gap-3 text-[#633D3D]">
                <Truck className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#292321]">Delivery & Advance Notice</p>
                  <p className="text-xs text-[#8A7770] mt-0.5">
                    Requires {product.preparationTime}. Scheduled chilled delivery across Dhaka;
                    {shopSettings.delivery_settings.free_above_bdt > 0
                      ? ` complimentary delivery on orders above ${formatBDT(shopSettings.delivery_settings.free_above_bdt)}.`
                      : ` standard delivery ${formatBDT(shopSettings.delivery_settings.inside_delivery_charge_bdt)}.`}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 text-[#633D3D]">
                <ShieldCheck className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#292321]">Ingredients & Storage</p>
                  <p className="text-xs text-[#8A7770] mt-0.5">{product.ingredientsNote}</p>
                  <p className="text-xs text-[#8A7770] mt-1">{product.storageNote}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#8A7770] pt-1">
                <Check className="w-3.5 h-3.5 text-[#C98F94]" />
                <span>Presented in a signature Maison Cake insulated ribbon box.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      <section className="py-14 sm:py-16 bg-[#F7EFE8]/55 border-t border-[#EDE3DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#633D3D] mb-8">
            You May Also Enjoy
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
