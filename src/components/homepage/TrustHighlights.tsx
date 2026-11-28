import { Award, Flame, Heart, Truck } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: Flame,
    title: 'Freshly Baked',
    detail: 'Baked to order in small daily batches',
  },
  {
    icon: Award,
    title: 'Premium Ingredients',
    detail: 'Fine couverture cocoa & cultured butter',
  },
  {
    icon: Heart,
    title: 'Made with Love',
    detail: 'Hand-piped finishes with artisan care',
  },
  {
    icon: Truck,
    title: 'Reliable Delivery',
    detail: 'Scheduled chilled doorstep delivery',
  },
];

export function TrustHighlights() {
  return (
    <section className="bg-[#F7EFE8] border-b border-[#EDE3DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#FFF9F3] border border-[#EDE3DC] flex items-center justify-center shrink-0 text-[#633D3D]">
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="font-serif text-sm sm:text-base font-medium text-[#292321]">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#8A7770] mt-0.5 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
