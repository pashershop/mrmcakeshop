import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/src/components/common/SafeImage';
import { SeoHead } from '@/src/components/common/SeoHead';
import { useStorefront } from '@/src/context/StorefrontContext';

export function CategoriesPage() {
  const { categories, shopSettings } = useStorefront();

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title={`Cake Collections & Categories — ${shopSettings.shop_name}`}
        description="Browse luxury cake categories including signature layer cakes, Belgian chocolate truffles, Korean bento cakes, wedding tiers, and eggless cakes."
        canonicalPath="/categories"
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Collections
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#633D3D]">
            Explore by Occasion & Style
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8A7770] max-w-2xl">
            From delicate Korean bento gift boxes to tiered botanical wedding cakes,
            select a collection tailored to your celebration.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((category) => (
            <article
              key={category.id}
              className="group bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(41,35,33,0.06)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7EFE8]">
                <SafeImage
                  src={category.image.url}
                  alt={category.name}
                  fallbackTitle={category.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <p className="text-xs text-[#8A7770] tabular-nums mb-1">
                  {category.productCount} {category.productCount === 1 ? 'Style' : 'Styles'}
                </p>
                <h2 className="font-serif text-2xl font-medium text-[#292321]">
                  {category.name}
                </h2>
                <p className="mt-2 text-sm text-[#8A7770] leading-relaxed flex-1">
                  {category.description}
                </p>
                <div className="mt-6 pt-4 border-t border-[#EDE3DC]">
                  <Link
                    to={`/cakes?category=${category.slug}`}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors"
                  >
                    <span>Explore Cakes</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
