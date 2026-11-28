import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, ExternalLink, MessageSquarePlus } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { SafeImage } from '@/src/components/common/SafeImage';
import { ApiClientError } from '@/src/lib/api/client';
import {
  ApiCustomRequest,
  fetchAdminCustomRequests,
  updateAdminCustomRequest,
} from '@/src/lib/api/marketing';
import { optimizeCloudinaryUrl } from '@/src/lib/cloudinary';

const REQUEST_STATUSES: ApiCustomRequest['status'][] = [
  'New',
  'Reviewing',
  'Quoted',
  'Accepted',
  'Rejected',
  'Completed',
];

export function AdminCustomRequestsPage() {
  const [requests, setRequests] = useState<ApiCustomRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState('');

  const loadRequests = async (filter: string) => {
    setLoading(true);
    try {
      const list = await fetchAdminCustomRequests(filter);
      setRequests(list);
      setError('');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load custom cake requests.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRequests(statusFilter);
  }, [statusFilter]);

  const handleStatusChange = async (id: string, nextStatus: ApiCustomRequest['status']) => {
    setSavingId(id);
    setError('');
    try {
      const updated = await updateAdminCustomRequest(id, { status: nextStatus });
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setSavedNotice('Request status updated.');
      window.setTimeout(() => setSavedNotice(''), 2500);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAddNote = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const note = (noteDrafts[id] || '').trim();
    if (!note) return;
    setSavingId(id);
    setError('');
    try {
      const updated = await updateAdminCustomRequest(id, { note });
      setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
      setNoteDrafts((prev) => ({ ...prev, [id]: '' }));
      setSavedNotice('Internal note added.');
      window.setTimeout(() => setSavedNotice(''), 2500);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save note.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminLayout title="Custom Cake Requests">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#8A7770]">
            Review bespoke cake inquiries, view reference imagery, quote pricing, and log notes.
          </p>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#633D3D]">
              <Check className="w-4 h-4 text-[#C98F94]" />
              <span>{savedNotice}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {(['All', ...REQUEST_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                statusFilter === st
                  ? 'bg-[#292321] text-[#FFF9F3] border-[#292321]'
                  : 'bg-[#FFFFFF] text-[#633D3D] border-[#EDE3DC] hover:bg-[#F7EFE8]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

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
            Loading custom cake requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#8A7770] bg-[#FFFFFF] border border-[#EDE3DC] rounded-xl">
            No custom cake inquiries in this filter.
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-lg font-semibold text-[#292321]">
                        {req.customerName}
                      </h2>
                      <span className="text-xs text-[#633D3D] tabular-nums">{req.phone}</span>
                      <span className="px-2.5 py-0.5 text-xs font-medium rounded border border-[#EDE3DC] bg-[#F7EFE8] text-[#633D3D]">
                        {req.status}
                      </span>
                    </div>

                    <p className="text-sm text-[#633D3D]">
                      {req.cakeType} · {req.cakeSize} · {req.flavour} · {req.eggType}
                    </p>
                    <p className="text-xs text-[#8A7770]">
                      Delivery Date: <strong className="text-[#292321]">{req.deliveryDate}</strong>{' '}
                      · Address: {req.deliveryAddress}
                    </p>
                    {req.specialInstructions && (
                      <p className="text-sm text-[#292321] bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg p-3 mt-2">
                        {req.specialInstructions}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
                    <div>
                      <label className="block text-[11px] font-medium text-[#8A7770] mb-1">
                        Update Status
                      </label>
                      <select
                        disabled={savingId === req.id}
                        value={req.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            req.id,
                            e.target.value as ApiCustomRequest['status']
                          )
                        }
                        className="px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                      >
                        {REQUEST_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {req.referenceImageUrl && (
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#EDE3DC] bg-[#F7EFE8]">
                          <SafeImage
                            src={optimizeCloudinaryUrl(req.referenceImageUrl, 240)}
                            alt="Custom cake inspiration"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <a
                          href={req.referenceImageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#633D3D] hover:underline"
                        >
                          <span>Full Image</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Internal Notes */}
                <div className="pt-4 border-t border-[#EDE3DC] space-y-3">
                  {req.notes.length > 0 && (
                    <ul className="space-y-1.5">
                      {req.notes.map((n) => (
                        <li
                          key={n.id}
                          className="text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg px-3 py-2 flex items-center justify-between gap-3"
                        >
                          <span className="text-[#292321]">{n.note}</span>
                          <span className="text-[#8A7770] tabular-nums shrink-0">
                            {new Date(n.createdAt).toLocaleDateString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    onSubmit={(e) => void handleAddNote(e, req.id)}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={noteDrafts[req.id] || ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Add internal quote or consultation note..."
                      className="flex-1 px-3 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                    />
                    <button
                      type="submit"
                      disabled={savingId === req.id}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#633D3D] text-[#FFF9F3] rounded-lg hover:bg-[#292321] disabled:opacity-60"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      <span>Add Note</span>
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
