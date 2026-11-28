import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '@/src/components/products/ProductCard';
import { useStorefront } from '@/src/context/StorefrontContext';

export function BestsellersSection() {
  const { products } = useStorefront();
  const bestsellers = products.filter((product) => product.isBestseller).slice(0, 6);
  const displayed = bestsellers.length > 0 ? bestsellers : products.slice(0, 6);

  return (
    <section className="py-16 sm:py-20 bg-[#F7EFE8]/60 border-y border-[#EDE3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
              House Signatures
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D] tracking-tight">
              Bestselling Cakes
            </h2>
          </div>
          <Link
            to="/cakes"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View Full Collection</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {displayed.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
