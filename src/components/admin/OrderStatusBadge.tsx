import { CheckCircle2, Clock, CookingPot, PackageCheck, Truck, XCircle } from 'lucide-react';
import { OrderStatus } from '@/src/types';

export function OrderStatusBadge({ status }: { status: OrderStatus | string }) {
  const config: Record<
    string,
    { icon: typeof Clock; classes: string }
  > = {
    Pending: {
      icon: Clock,
      classes: 'bg-[#F7EFE8] text-[#633D3D] border-[#EDE3DC]',
    },
    Confirmed: {
      icon: CheckCircle2,
      classes: 'bg-[#FFF9F3] text-[#633D3D] border-[#C98F94]/50',
    },
    Preparing: {
      icon: CookingPot,
      classes: 'bg-[#E8BFC2]/25 text-[#633D3D] border-[#C98F94]/50',
    },
    'Ready for Delivery': {
      icon: PackageCheck,
      classes: 'bg-[#F7EFE8] text-[#292321] border-[#633D3D]/30',
    },
    'Out for Delivery': {
      icon: Truck,
      classes: 'bg-[#292321]/10 text-[#292321] border-[#292321]/25',
    },
    Delivered: {
      icon: CheckCircle2,
      classes: 'bg-[#292321] text-[#FFF9F3] border-[#292321]',
    },
    Cancelled: {
      icon: XCircle,
      classes: 'bg-[#E8BFC2]/20 text-[#8A7770] border-[#C98F94]/40',
    },
  };

  const entry = config[status] || config.Pending;
  const Icon = entry.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap ${entry.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
