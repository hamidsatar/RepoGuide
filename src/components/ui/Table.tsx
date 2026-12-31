import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn('w-full text-left border-collapse', className)}>{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-white/[0.06] text-xs font-medium text-slate-400">
      {children}
    </thead>
  );
}

export function TH({ children, className }: { children: ReactNode; className?: string }) {
  return <th className={cn('px-5 py-3 whitespace-nowrap font-medium', className)}>{children}</th>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-white/[0.05] text-sm">{children}</tbody>;
}

export function TR({ children, className }: { children: ReactNode; className?: string }) {
  return <tr className={cn('hover:bg-white/[0.025] transition-colors', className)}>{children}</tr>;
}

export function TD({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn('px-5 py-3.5 text-slate-200 align-middle', className)}>{children}</td>;
}
