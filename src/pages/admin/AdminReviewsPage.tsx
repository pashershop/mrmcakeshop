import { useEffect, useState } from 'react';
import { AlertCircle, Check, EyeOff, Star, Trash2 } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { ApiClientError } from '@/src/lib/api/client';
import {
  ApiReview,
  deleteAdminReview,
  fetchAdminReviews,
  updateAdminReview,
} from '@/src/lib/api/marketing';

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ApiReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    try {
      const list = await fetchAdminReviews();
      setReviews(list);
      setError('');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReviews();
  }, []);

  const setApproval = async (id: string, approved: boolean) => {
    setError('');
    try {
      await updateAdminReview(id, { is_approved: approved });
      setReviews((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, isApproved: approved, status: approved ? 'Published' : 'Pending' }
            : r
        )
      );
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update review.');
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await deleteAdminReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to delete review.');
    }
  };

  return (
    <AdminLayout title="Customer Reviews">
      <div className="space-y-6">
        <p className="text-sm text-[#8A7770]">
          Approve, hide, or remove verified customer cake reviews displayed on the storefront.
        </p>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-[#E8BFC2]/25 border border-[#C98F94] flex items-center gap-2.5 text-sm text-[#633D3D]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center text-sm text-[#8A7770] bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl">
            Loading customer reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#8A7770] bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl">
            No customer reviews submitted yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {reviews.map((review) => {
              const published = review.isApproved || review.status === 'Published';
              return (
                <div
                  key={review.id}
                  className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-serif text-lg font-medium text-[#292321]">
                          {review.customerName}
                        </p>
                        <p className="text-xs text-[#8A7770]">
                          {review.productName} · {new Date(review.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                          published
                            ? 'bg-[#292321] text-[#FFF9F3] border-[#292321]'
                            : 'bg-[#F7EFE8] text-[#633D3D] border-[#EDE3DC]'
                        }`}
                      >
                        {published ? 'Published' : 'Hidden / Pending'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 mt-3 text-[#C98F94]">
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#C98F94]" />
                      ))}
                    </div>

                    <p className="mt-3 text-sm text-[#292321] leading-relaxed">
                      &ldquo;{review.reviewText}&rdquo;
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#EDE3DC] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void setApproval(review.id, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#EDE3DC] rounded-lg text-[#633D3D] hover:bg-[#F7EFE8]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void setApproval(review.id, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#EDE3DC] rounded-lg text-[#8A7770] hover:bg-[#F7EFE8]"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDelete(review.id)}
                      aria-label="Delete review"
                      className="p-2 rounded-lg border border-[#EDE3DC] text-[#633D3D] hover:bg-[#E8BFC2]/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
