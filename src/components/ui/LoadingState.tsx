export function LoadingRows({ count = 4 }: { count?: number }) {
  return (
    <div className="divide-y divide-white/[0.05]">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4 animate-pulse">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-48 rounded bg-white/[0.06]" />
            <div className="h-3 w-72 max-w-full rounded bg-white/[0.04]" />
          </div>
          <div className="h-4 w-20 rounded bg-white/[0.06]" />
        </div>
      ))}
    </div>
  );
}

export function PageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-slate-400">
      <div className="h-6 w-6 rounded-full border-2 border-white/[0.1] border-t-blue-500 animate-spin" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
