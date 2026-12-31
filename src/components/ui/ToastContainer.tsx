import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { cn } from '../../utils/cn';

export function ToastContainer() {
  const { notifications, dismiss } = useNotifications();

  if (notifications.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      {notifications.map((item) => {
        const Icon =
          item.type === 'success'
            ? CheckCircle2
            : item.type === 'error'
              ? AlertCircle
              : Info;
        const accentColor =
          item.type === 'success'
            ? 'text-emerald-400'
            : item.type === 'error'
              ? 'text-rose-400'
              : item.type === 'warning'
                ? 'text-amber-400'
                : 'text-cyan-400';

        return (
          <div
            key={item.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-xl bg-[#151926] border border-white/[0.1] p-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
          >
            <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', accentColor)} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">{item.title}</p>
              {item.message && <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">{item.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="text-slate-500 hover:text-slate-200 cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
