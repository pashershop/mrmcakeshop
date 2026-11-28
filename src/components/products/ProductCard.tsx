import { Heart, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { useWishlist } from '@/src/context/WishlistContext';
import { formatBDT } from '@/src/lib/format';
import { Product } from '@/src/types';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = isWishlisted(product.id);

  return (
    <article className="group flex flex-col bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(41,35,33,0.06)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7EFE8]">
        <Link to={`/cake/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.images[0]?.url}
            alt={product.images[0]?.alt || product.name}
            fallbackTitle={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FFFFFF]/90 backdrop-blur-xs border border-[#EDE3DC] flex items-center justify-center text-[#633D3D] transition-colors hover:bg-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#633D3D]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-[#C98F94] text-[#C98F94]' : 'text-[#633D3D]'
            }`}
            strokeWidth={1.75}
          />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2 text-xs text-[#8A7770] mb-1.5">
          <span>{product.categoryName}</span>
          {product.isBestseller && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#C98F94]">Bestseller</span>
            </>
          )}
        </div>

        <Link to={`/cake/${product.slug}`} className="block">
          <h3 className="font-serif text-lg font-medium text-[#292321] group-hover:text-[#633D3D] transition-colors leading-snug">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-sm text-[#8A7770] line-clamp-2 leading-relaxed">
          {product.shortDescription}
        </p>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-[#EDE3DC]/70 mt-4">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-semibold text-[#633D3D]">
              {formatBDT(product.basePrice)}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-[#8A7770] line-through">
                {formatBDT(product.originalPrice)}
              </span>
            )}
          </div>

          <Link
            to={`/cake/${product.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#292321] hover:text-[#633D3D] transition-colors whitespace-nowrap shrink-0 py-1.5"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
