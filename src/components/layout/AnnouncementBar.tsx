import { X } from 'lucide-react';
import { useState } from 'react';
import { BRAND_CONFIG } from '@/src/config/brand';

export function AnnouncementBar() {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <div className="bg-[#F7EFE8] border-b border-[#EDE3DC] text-[#633D3D] px-4 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="w-5 hidden sm:block" aria-hidden="true" />
        <p className="text-xs font-normal tracking-wide text-center flex-1">
          {BRAND_CONFIG.announcementText}
        </p>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss announcement"
          className="text-[#8A7770] hover:text-[#292321] transition-colors p-0.5 rounded"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
