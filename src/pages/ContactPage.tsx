import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SeoHead } from '@/src/components/common/SeoHead';
import { useStorefront } from '@/src/context/StorefrontContext';
import { ApiClientError } from '@/src/lib/api/client';
import { submitPublicContactMessage } from '@/src/lib/api/marketing';

export function ContactPage() {
  const { shopSettings } = useStorefront();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (
      trimmedName.length < 2 ||
      trimmedMessage.length < 5 ||
      (!trimmedEmail && !trimmedPhone)
    ) {
      setError(
        'Please enter your name, a contact email or phone number, and your message (at least 5 characters).'
      );
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await submitPublicContactMessage({
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        message: trimmedMessage,
      });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      if (err instanceof ApiClientError && !err.isNetworkError) {
        setError(err.message);
      } else {
        setError(
          `Unable to submit the inquiry form right now. Please message us directly on WhatsApp at ${shopSettings.whatsapp_number}.`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title={`Contact Us — ${shopSettings.shop_name} | Dhaka Patisserie`}
        description={`Contact ${shopSettings.shop_name} in ${shopSettings.district || 'Dhaka'} for celebration cake orders, delivery schedules, or event catering inquiries.`}
        canonicalPath="/contact"
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
            Get in Touch
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#633D3D]">
            Contact Our Atelier
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Have a question about an upcoming order, delivery availability, or custom event
            catering? Reach out and our team will be glad to assist.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Contact Form */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-medium text-[#292321] mb-6">
              Send Us a Message
            </h2>

            {sent ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#C98F94] mx-auto" />
                <h3 className="font-serif text-xl text-[#633D3D]">
                  Message Received
                </h3>
                <p className="text-sm text-[#8A7770] max-w-md mx-auto">
                  Thank you for writing to {shopSettings.shop_name}. For urgent orders, you can
                  also reach us directly on WhatsApp at {shopSettings.whatsapp_number}.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-4 px-5 py-2.5 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-medium text-[#292321] mb-1.5"
                    >
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      disabled={submitting}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-[#292321] mb-1.5"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      disabled={submitting}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-medium text-[#292321] mb-1.5"
                  >
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    disabled={submitting}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-[#292321] mb-1.5"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    disabled={submitting}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your event date, cake inquiry, or question..."
                    className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#633D3D]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>

          {/* Atelier Details & Delivery Areas */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="font-serif text-xl font-medium text-[#292321]">
                Atelier & Contact Details
              </h2>

              <ul className="space-y-4 text-sm text-[#633D3D]">
                <li className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="block text-xs text-[#8A7770]">Phone</span>
                    <span>{shopSettings.phone}</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="block text-xs text-[#8A7770]">WhatsApp</span>
                    <span>{shopSettings.whatsapp_number}</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="block text-xs text-[#8A7770]">Email</span>
                    <span>{shopSettings.email}</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="block text-xs text-[#8A7770]">Pickup Studio</span>
                    <span>{shopSettings.address}</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="block text-xs text-[#8A7770]">Business Hours</span>
                    <span>{shopSettings.business_hours}</span>
                    {shopSettings.closed_days && shopSettings.closed_days !== 'None' && (
                      <span className="block text-xs text-[#8A7770] mt-0.5">
                        Closed: {shopSettings.closed_days}
                      </span>
                    )}
                  </div>
                </li>
              </ul>
            </div>

            {/* Delivery Coverage */}
            <div className="bg-[#F7EFE8] border border-[#EDE3DC] rounded-2xl p-8 text-center min-h-[200px] flex flex-col items-center justify-center">
              <MapPin className="w-7 h-7 text-[#C98F94] mb-2" strokeWidth={1.5} />
              <p className="font-serif text-lg text-[#633D3D]">
                {shopSettings.district || 'Dhaka'} Delivery Coverage
              </p>
              <p className="text-xs text-[#8A7770] mt-1.5 max-w-xs leading-relaxed">
                Serving {shopSettings.delivery_settings.delivery_areas.join(', ')} and surrounding areas.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
