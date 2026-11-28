import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { useStorefront } from '@/src/context/StorefrontContext';

export function CategoryShowcase() {
  const { categories } = useStorefront();

  return (
    <section className="py-16 sm:py-20 bg-[#FFF9F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
              Curated Collections
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D] tracking-tight">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors whitespace-nowrap shrink-0"
          >
            <span>All Categories</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/cakes?category=${category.slug}`}
              className="group flex flex-col bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(41,35,33,0.06)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7EFE8]">
                <SafeImage
                  src={category.image.url}
                  alt={category.name}
                  fallbackTitle={category.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-serif text-xl font-medium text-[#292321] group-hover:text-[#633D3D] transition-colors">
                  {category.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#8A7770] leading-relaxed flex-1">
                  {category.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#633D3D] group-hover:text-[#292321]">
                  <span>Explore {category.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
