import { SeoHead } from '@/src/components/common/SeoHead';
import { useStorefront } from '@/src/context/StorefrontContext';

export function PrivacyPolicyPage() {
  const { shopSettings } = useStorefront();

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title={`Privacy Policy — ${shopSettings.shop_name}`}
        description={`Read how ${shopSettings.shop_name} collects, protects, and uses order, delivery, and customer inquiry details in Bangladesh.`}
        canonicalPath="/privacy-policy"
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Policies & Trust
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#633D3D]">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-[#8A7770]">
            How {shopSettings.shop_name} handles customer order, delivery, and contact records.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-10 space-y-8 text-sm sm:text-base text-[#8A7770] leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#292321]">
              1. Information We Collect
            </h2>
            <p>
              When you place a cake order, submit a custom cake inquiry, or join our seasonal
              mailing list with {shopSettings.shop_name}, we collect only the details needed to
              prepare and deliver your request—such as your name, mobile number, optional email
              address, delivery address, preferred delivery window, and cake inscription notes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#292321]">
              2. How Your Information Is Used
            </h2>
            <p>
              Contact and delivery details are used strictly to confirm cake availability,
              verify manual mobile wallet references when applicable, coordinate kitchen
              preparation, schedule courier delivery, and share order status updates.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#292321]">
              3. Browser Storage & Order Records
            </h2>
            <p>
              Your shopping bag and saved wishlist items are stored locally in your browser so
              your selections remain available between visits. Confirmed orders, custom cake
              requests, and contact inquiries are stored securely on our backend database for
              fulfillment and customer support.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-xl font-medium text-[#292321]">
              4. Contact for Privacy Questions
            </h2>
            <p>
              For questions, corrections, or deletion requests regarding your order records,
              please write to {shopSettings.email} or reach us at {shopSettings.phone}.
            </p>
          </section>
        </div>
      </section>
    </div>
  );
}
