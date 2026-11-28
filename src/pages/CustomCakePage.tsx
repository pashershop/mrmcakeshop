import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, Info, Loader2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/src/components/common/SeoHead';
import { ApiClientError } from '@/src/lib/api/client';
import {
  createPublicCustomRequest,
  uploadPublicCustomRequestImage,
} from '@/src/lib/api/marketing';
import { validateImageFileClient } from '@/src/lib/cloudinary';
import { validateBangladeshPhone } from '@/src/lib/format';
import { EggOption } from '@/src/types';

interface FormErrors {
  customerName?: string;
  mobileNumber?: string;
  preferredDeliveryDate?: string;
  deliveryAddress?: string;
}

export function CustomCakePage() {
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [cakeType, setCakeType] = useState('Birthday Cake');
  const [cakeSize, setCakeSize] = useState('2 lb');
  const [flavour, setFlavour] = useState('Belgian Chocolate Truffle');
  const [eggOption, setEggOption] = useState<EggOption>('With Egg');
  const [preferredDeliveryDate, setPreferredDeliveryDate] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [referenceFileName, setReferenceFileName] = useState<string | null>(null);
  const [referencePreviewUrl, setReferencePreviewUrl] = useState<string | null>(null);
  const [referenceSecureUrl, setReferenceSecureUrl] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageError, setImageError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedRequest, setSubmittedRequest] = useState<{
    id: string;
    status: string;
    customerName: string;
    deliveryDate: string;
  } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageError('');
    const validationErr = validateImageFileClient(file, 3 * 1024 * 1024);
    if (validationErr) {
      setImageError(validationErr);
      e.target.value = '';
      return;
    }

    setReferenceFileName(file.name);
    const localUrl = URL.createObjectURL(file);
    setReferencePreviewUrl(localUrl);
    setUploadingImage(true);

    try {
      const uploaded = await uploadPublicCustomRequestImage(file);
      setReferenceSecureUrl(uploaded.secureUrl);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not upload reference photo right now. You may still submit the inquiry.';
      setImageError(msg);
      setReferenceSecureUrl('');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const clearReferenceImage = () => {
    setReferenceFileName(null);
    setReferencePreviewUrl(null);
    setReferenceSecureUrl('');
    setImageError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const nextErrors: FormErrors = {};
    if (!customerName.trim()) {
      nextErrors.customerName = 'Please enter your name.';
    }
    if (!mobileNumber.trim() || !validateBangladeshPhone(mobileNumber)) {
      nextErrors.mobileNumber = 'Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).';
    }
    if (!preferredDeliveryDate) {
      nextErrors.preferredDeliveryDate = 'Please select a preferred delivery date.';
    }
    if (!deliveryAddress.trim() || deliveryAddress.trim().length < 8) {
      nextErrors.deliveryAddress = 'Please enter a complete delivery address.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (uploadingImage) {
      setSubmitError('Please wait for your reference photo upload to finish.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPublicCustomRequest({
        customer_name: customerName.trim(),
        phone: mobileNumber.trim(),
        cake_type: cakeType,
        cake_size: cakeSize,
        flavour,
        egg_type: eggOption,
        delivery_date: preferredDeliveryDate,
        delivery_address: deliveryAddress.trim(),
        reference_image_url: referenceSecureUrl || undefined,
        special_instructions: specialInstructions.trim() || undefined,
      });

      setSubmittedRequest(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiClientError && err.isNetworkError) {
        setSubmitError(
          'Unable to reach our inquiry server right now. Please try again shortly or message us on WhatsApp.'
        );
      } else {
        setSubmitError(
          err instanceof Error ? err.message : 'Unable to submit your custom cake request.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title="Custom Cake Inquiries — Maison Cake | Bespoke Cakes in Dhaka"
        description="Request a bespoke birthday, wedding, or anniversary cake in Dhaka. Choose tiers, flavours, egg or eggless options, and upload an inspiration photo."
        canonicalPath="/custom-cake"
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Bespoke Atelier Orders
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#633D3D]">
            Create Your Custom Cake
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Share your inspiration, palette, and flavour preferences. Our pastry team will
            review your request and reach out with a tailored design confirmation.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {submittedRequest ? (
          <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-8 sm:p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#C98F94] mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-xs uppercase tracking-widest text-[#8A7770] mb-1">
              Inquiry Logged · Status: {submittedRequest.status}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#633D3D]">
              Custom Cake Request Received
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#8A7770] max-w-lg mx-auto leading-relaxed">
              Thank you, <span className="text-[#292321] font-medium">{submittedRequest.customerName}</span>.
              Your inquiry reference is{' '}
              <span className="font-medium text-[#633D3D] tabular-nums">
                {submittedRequest.id.slice(0, 8).toUpperCase()}
              </span>{' '}
              for <span className="text-[#292321] font-medium">{submittedRequest.deliveryDate}</span>.
              Final pricing and availability are always confirmed directly by our shop before
              baking begins.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setSubmittedRequest(null);
                  setSpecialInstructions('');
                  clearReferenceImage();
                }}
                className="px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors"
              >
                Submit Another Request
              </button>
              <Link
                to="/cakes"
                className="px-6 py-3 border border-[#EDE3DC] text-[#633D3D] text-sm font-medium rounded-lg hover:bg-[#F7EFE8] transition-colors"
              >
                Browse Signature Cakes
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-10 space-y-6"
          >
            <div className="p-4 rounded-xl bg-[#F7EFE8] border border-[#EDE3DC] flex items-start gap-3">
              <Info className="w-4 h-4 text-[#633D3D] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#633D3D] leading-relaxed">
                <strong>Pricing Note:</strong> Custom cakes are quoted individually based on
                tier structure, detailing, and florals. The final price will be confirmed by
                the shop after reviewing your request.
              </p>
            </div>

            {submitError && (
              <div className="p-4 rounded-xl bg-[#FFF5F5] border border-[#E8BFC2] flex items-start gap-3 text-sm text-[#633D3D]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-[#633D3D]">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                />
                {errors.mobileNumber && (
                  <p className="mt-1 text-xs text-[#633D3D]">{errors.mobileNumber}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Cake Type
                </label>
                <select
                  value={cakeType}
                  onChange={(e) => setCakeType(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                >
                  <option>Birthday Cake</option>
                  <option>Wedding / Engagement Tiered Cake</option>
                  <option>Bento Gift Cake</option>
                  <option>Anniversary Cake</option>
                  <option>Baby Shower / Naming Ceremony</option>
                  <option>Cupcake Tower</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Estimated Size
                </label>
                <select
                  value={cakeSize}
                  onChange={(e) => setCakeSize(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                >
                  <option>0.5 lb (Bento)</option>
                  <option>1 lb</option>
                  <option>2 lb</option>
                  <option>3 lb</option>
                  <option>4 lb (Two-Tier)</option>
                  <option>5+ lb (Multi-Tier)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Flavour
                </label>
                <select
                  value={flavour}
                  onChange={(e) => setFlavour(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                >
                  <option>Belgian Chocolate Truffle</option>
                  <option>Strawberry Chantilly</option>
                  <option>Madagascar Vanilla Bean</option>
                  <option>Rose & Pistachio</option>
                  <option>Lemon Berry Velvet</option>
                  <option>Salted Caramel Espresso</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
              <div>
                <span className="block text-sm font-medium text-[#292321] mb-1.5">
                  Egg / Eggless
                </span>
                <div className="inline-flex p-1 bg-[#F7EFE8] border border-[#EDE3DC] rounded-lg">
                  {(['With Egg', 'Eggless'] as EggOption[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setEggOption(opt)}
                      className={`px-4 py-2 text-sm rounded-md transition-colors ${
                        eggOption === opt
                          ? 'bg-[#FFFFFF] text-[#292321] font-medium shadow-xs'
                          : 'text-[#8A7770]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Preferred Delivery Date *
                </label>
                <input
                  type="date"
                  value={preferredDeliveryDate}
                  onChange={(e) => setPreferredDeliveryDate(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                />
                {errors.preferredDeliveryDate && (
                  <p className="mt-1 text-xs text-[#633D3D]">
                    {errors.preferredDeliveryDate}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#292321] mb-1.5">
                Delivery Address *
              </label>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House, Road, Area, Dhaka"
                className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
              {errors.deliveryAddress && (
                <p className="mt-1 text-xs text-[#633D3D]">{errors.deliveryAddress}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#292321] mb-1.5">
                Special Instructions & Design Notes
              </label>
              <textarea
                rows={4}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Colour palette, cake inscription, floral style, or dietary notes..."
                className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
            </div>

            {/* Cloudinary Reference Image Upload */}
            <div>
              <span className="block text-sm font-medium text-[#292321] mb-1.5">
                Reference Cake Photo (Optional · Max 3 MB)
              </span>
              {referencePreviewUrl ? (
                <div className="flex items-center gap-4 p-4 bg-[#FFF9F3] border border-[#EDE3DC] rounded-xl">
                  <img
                    src={referenceSecureUrl || referencePreviewUrl}
                    alt="Reference cake preview"
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-lg object-cover border border-[#EDE3DC]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#292321] truncate">
                      {referenceFileName}
                    </p>
                    <p className="text-xs text-[#8A7770] mt-0.5 flex items-center gap-1.5">
                      {uploadingImage ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C98F94]" />
                          <span>Uploading securely...</span>
                        </>
                      ) : referenceSecureUrl ? (
                        <span className="text-[#633D3D]">Uploaded & attached to your request</span>
                      ) : (
                        <span>Upload unavailable in preview</span>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearReferenceImage}
                    aria-label="Remove reference image"
                    className="p-2 text-[#8A7770] hover:text-[#292321]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-6 border border-dashed border-[#C98F94] rounded-xl bg-[#FFF9F3] cursor-pointer hover:bg-[#F7EFE8]/60 transition-colors">
                  <ImagePlus className="w-6 h-6 text-[#C98F94] mb-2" strokeWidth={1.5} />
                  <span className="text-sm font-medium text-[#633D3D]">
                    Choose a reference photo
                  </span>
                  <span className="text-xs text-[#8A7770] mt-1">
                    JPG, PNG, WebP, or AVIF up to 3 MB
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
              {imageError && <p className="mt-1.5 text-xs text-[#633D3D]">{imageError}</p>}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting || uploadingImage}
                className="w-full sm:w-auto px-8 py-3.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Submitting Inquiry...' : 'Submit Custom Cake Request'}</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
