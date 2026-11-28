import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/src/components/common/SeoHead';
import { FAQS } from '@/src/data/faqs';

export function FAQPage() {
  const [openId, setOpenId] = useState<string | null>(FAQS[0]?.id || null);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title="Frequently Asked Questions — Maison Cake | Ordering & Delivery"
        description="Answers on lead times, custom cake inquiries, Cash on Delivery, manual bKash/Nagad verification, Dhaka delivery, and order tracking."
        canonicalPath="/faq"
        jsonLd={faqSchema}
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Frequently Asked Questions
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D]">
            Ordering, Customisation & Delivery
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8A7770]">
            Clear answers on lead times, bespoke designs, payment options, and order
            tracking.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-4">
        {FAQS.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div
              key={faq.id}
              className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                aria-expanded={isOpen}
                className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-[#F7EFE8]/40 transition-colors"
              >
                <div>
                  <span className="block text-xs text-[#C98F94] font-medium mb-1">
                    {faq.category}
                  </span>
                  <span className="font-serif text-lg font-medium text-[#292321]">
                    {faq.question}
                  </span>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-[#633D3D] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-6 pb-5 pt-1 text-sm text-[#8A7770] leading-relaxed border-t border-[#EDE3DC]/60">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}

        <div className="pt-8 text-center">
          <p className="text-sm text-[#8A7770] mb-4">
            Still need assistance with a specific celebration cake?
          </p>
          <Link
            to="/contact"
            className="inline-block px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
          >
            Contact Our Team
          </Link>
        </div>
      </section>
    </div>
  );
}
