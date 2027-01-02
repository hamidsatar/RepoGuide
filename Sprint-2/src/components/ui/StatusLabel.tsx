import { cn } from '../../utils/cn';

const STATUS_MAP: Record<string, { label: string; colorClass: string }> = {
  queued: { label: 'In queue', colorClass: 'text-cyan-300' },
  pending: { label: 'Awaiting analysis', colorClass: 'text-amber-300' },
  processing: { label: 'Analyzing...', colorClass: 'text-blue-300' },
  completed: { label: 'Completed', colorClass: 'text-emerald-300' },
  failed: { label: 'Failed', colorClass: 'text-rose-300' },
  none: { label: 'Not analyzed', colorClass: 'text-slate-500' },
};

export function StatusLabel({ status }: { status: string }) {
  const meta = STATUS_MAP[status] || {
    label: status.charAt(0).toUpperCase() + status.slice(1),
    colorClass: 'text-slate-300',
  };

  return (
    <span className={cn('text-xs font-medium whitespace-nowrap', meta.colorClass)}>
      {meta.label}
    </span>
  );
}
