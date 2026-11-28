import { Star } from 'lucide-react';
import { useStorefront } from '@/src/context/StorefrontContext';

export function TestimonialsSection() {
  const { testimonials } = useStorefront();
  const allDemo = testimonials.every((t) => t.isDemo);

  return (
    <section className="py-16 sm:py-20 bg-[#F7EFE8]/55 border-y border-[#EDE3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Kind Words · Customer Reviews
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D] tracking-tight">
            Celebrated Around the Table
          </h2>
          {allDemo && (
            <p className="mt-2 text-xs text-[#8A7770]">
              Featured patisserie guest reflections — published reviews from verified shop orders appear here.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {testimonials.slice(0, 6).map((item) => (
            <blockquote
              key={item.id}
              className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-1 text-[#C98F94] mb-4" aria-label={`${item.rating} out of 5 stars`}>
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#C98F94] text-[#C98F94]" />
                  ))}
                </div>
                <p className="text-sm sm:text-base text-[#292321] leading-relaxed">
                  “{item.reviewText}”
                </p>
              </div>

              <footer className="mt-6 pt-4 border-t border-[#EDE3DC] flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#633D3D]">{item.customerFirstName}</span>
                {item.productName && (
                  <span className="text-[#8A7770] truncate">{item.productName}</span>
                )}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
