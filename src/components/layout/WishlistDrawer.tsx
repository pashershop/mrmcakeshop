import { useEffect } from 'react';
import { Heart, Trash2, X, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { useWishlist } from '@/src/context/WishlistContext';
import { formatBDT } from '@/src/lib/format';

export function WishlistDrawer() {
  const { isDrawerOpen, closeDrawer, wishlistProducts, toggleWishlist } = useWishlist();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Saved Wishlist">
      <div
        className="fixed inset-0 bg-[#292321]/40 backdrop-blur-[2px]"
        onClick={closeDrawer}
      />

      <div className="relative z-10 w-full max-w-md bg-[#FFF9F3] h-full flex flex-col border-l border-[#EDE3DC] shadow-xl">
        <div className="px-6 py-5 border-b border-[#EDE3DC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Heart className="w-4 h-4 text-[#C98F94] fill-[#C98F94]" />
            <h2 className="font-serif text-xl font-medium text-[#292321]">
              Saved Cakes ({wishlistProducts.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close wishlist"
            className="p-2 rounded-full text-[#8A7770] hover:text-[#292321] hover:bg-[#F7EFE8] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {wishlistProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <Heart className="w-10 h-10 text-[#E8BFC2] mb-4" strokeWidth={1.5} />
              <p className="font-serif text-lg text-[#292321] mb-1">Your wishlist is empty</p>
              <p className="text-sm text-[#8A7770] max-w-xs mb-6">
                Tap the heart icon on any cake to save your favourites for upcoming celebrations.
              </p>
              <Link
                to="/cakes"
                onClick={closeDrawer}
                className="px-5 py-2.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
              >
                Explore Our Cakes
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {wishlistProducts.map((product) => (
                <li
                  key={product.id}
                  className="flex gap-4 p-3 bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl"
                >
                  <Link
                    to={`/cake/${product.slug}`}
                    onClick={closeDrawer}
                    className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#F7EFE8]"
                  >
                    <SafeImage
                      src={product.images[0]?.url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <Link
                        to={`/cake/${product.slug}`}
                        onClick={closeDrawer}
                        className="font-serif text-base font-medium text-[#292321] hover:text-[#633D3D] block truncate"
                      >
                        {product.name}
                      </Link>
                      <p className="text-sm font-semibold text-[#633D3D] tabular-nums mt-0.5">
                        From {formatBDT(product.basePrice)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <Link
                        to={`/cake/${product.slug}`}
                        onClick={closeDrawer}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#292321] hover:text-[#633D3D]"
                      >
                        <span>Select Size</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="text-xs text-[#8A7770] hover:text-[#633D3D] inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
