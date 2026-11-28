import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { ApiClientError } from '@/src/lib/api/client';
import { subscribePublicNewsletter } from '@/src/lib/api/marketing';

export function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await subscribePublicNewsletter(trimmed);
      setSubscribed(true);
      setStatusMessage(
        'Thank you for joining our seasonal tasting list. We look forward to sharing upcoming cake editions with you.'
      );
      setEmail('');
    } catch (err) {
      if (err instanceof ApiClientError && !err.isNetworkError) {
        setError(err.message);
      } else {
        setError(
          'Unable to reach our mailing list service right now. Please try again in a moment.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-16 bg-[#F7EFE8] border-t border-[#EDE3DC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#C98F94] mb-2">
          Seasonal Menus & Notes
        </p>
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#633D3D] text-balance">
          Receive Seasonal Cake Editions & Atelier Updates
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#8A7770] max-w-xl mx-auto">
          Join our quiet mailing list for festive flavours, limited bento drops, and
          advance pre-order windows.
        </p>

        {subscribed ? (
          <div className="mt-7 inline-flex items-center gap-2.5 px-5 py-3 rounded-lg bg-[#FFFFFF] border border-[#EDE3DC] text-sm text-[#633D3D]">
            <Check className="w-4 h-4 text-[#C98F94] shrink-0" />
            <span>{statusMessage}</span>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-7 max-w-md mx-auto flex flex-col sm:flex-row gap-3"
          >
            <input
              type="email"
              value={email}
              disabled={submitting}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter your email address"
              aria-label="Email address"
              className="flex-1 px-4 py-3 text-sm bg-[#FFFFFF] border border-[#EDE3DC] rounded-lg text-[#292321] placeholder:text-[#8A7770] focus:outline-none focus:border-[#633D3D] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {submitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-2 text-xs text-[#633D3D] font-medium">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
