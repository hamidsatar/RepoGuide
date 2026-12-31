import { type ButtonHTMLAttributes, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading = false, disabled, children, type = 'button', ...props }, ref) => {
    const variantClasses = {
      primary:
        'bg-blue-600 text-white hover:bg-blue-500 border border-blue-400/20 shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.12)] focus-visible:ring-blue-500/50',
      secondary:
        'bg-[#171b27] text-slate-100 hover:bg-[#1e2433] border border-white/[0.09] shadow-[0_1px_2px_rgba(0,0,0,0.3)] focus-visible:ring-slate-400/40',
      ghost:
        'bg-transparent text-slate-400 hover:bg-white/[0.06] hover:text-slate-100 border border-transparent focus-visible:ring-slate-400/40',
      danger:
        'bg-rose-600/90 text-white hover:bg-rose-500 border border-rose-400/20 focus-visible:ring-rose-500/50',
    };

    const sizeClasses = {
      sm: 'h-8.5 px-3 text-xs gap-1.5',
      md: 'h-10 px-4 text-sm gap-2',
      lg: 'h-11 px-5 text-sm gap-2',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0b0f] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
