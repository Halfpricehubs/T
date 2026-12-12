import { getStatusConfig } from '@/lib/shipment-status';

export function StatusBadge({ status, size = 'sm' }: { status: string; size?: 'xs' | 'sm' }) {
  const cfg = getStatusConfig(status);
  const cls = size === 'xs'
    ? 'text-xs px-1.5 py-0.5 rounded-full font-medium'
    : 'text-xs px-2.5 py-1 rounded-full font-semibold';
  return (
    <span className={`inline-flex items-center gap-1.5 ${cls} ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotColor}`} />
      {cfg.label}
    </span>
  );
}
