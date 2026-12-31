import { type TextareaHTMLAttributes, forwardRef, useId } from 'react';
import { cn } from '../../utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, id, rows = 4, ...props }, ref) => {
    const generatedId = useId();
    const areaId = id || generatedId;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={areaId} className="block text-[13px] font-medium text-slate-300">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={areaId}
          rows={rows}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full rounded-lg bg-[#0d1018] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 border border-white/[0.08] transition-all duration-150 focus:outline-none focus:border-blue-500/80 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-55 disabled:cursor-not-allowed resize-y',
            error && 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/20',
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-rose-400">{error}</p>
        ) : hint ? (
          <p className="text-xs text-slate-500">{hint}</p>
        ) : null}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
