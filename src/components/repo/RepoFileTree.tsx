import { useState } from 'react';
import { FileCode2, Folder, ShieldAlert } from 'lucide-react';
import { formatBytes } from '../../utils/formatters';
import type { GitHubTreeItem } from '../../types';

interface RepoFileTreeProps {
  items: GitHubTreeItem[];
  truncated: boolean;
  totalCount: number;
}

export function RepoFileTree({ items, truncated, totalCount }: RepoFileTreeProps) {
  const [filter, setFilter] = useState<'all' | 'supported' | 'sensitive'>('all');

  const filtered = items.filter((item) => {
    if (filter === 'supported') return item.isSupported;
    if (filter === 'sensitive') return item.isSensitive;
    return true;
  });

  const supportedCount = items.filter((i) => i.isSupported).length;
  const sensitiveCount = items.filter((i) => i.isSensitive).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0a0c12] border border-white/[0.06] w-fit">
          {(
            [
              { key: 'all', label: `All (${items.length})` },
              { key: 'supported', label: `Code (${supportedCount})` },
              { key: 'sensitive', label: `Excluded (${sensitiveCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.key
                  ? 'bg-white/[0.1] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 tabular-nums">
          {truncated ? `Showing ${items.length} of ${totalCount} items` : `${totalCount} items`}
        </p>
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-[#0b0d14] max-h-96 overflow-y-auto divide-y divide-white/[0.04]">
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-400">
            No files match this filter.
          </p>
        ) : (
          filtered.map((item) => (
            <div
              key={item.path}
              className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs hover:bg-white/[0.025] transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.isSensitive ? (
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                ) : item.type === 'tree' ? (
                  <Folder className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                ) : (
                  <FileCode2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                )}
                <span className="font-mono text-slate-200 truncate">{item.path}</span>
              </div>
              <div className="flex items-center gap-4 shrink-0 text-slate-500 tabular-nums">
                <span className={item.isSensitive ? 'text-amber-300' : item.isSupported ? 'text-slate-300' : 'text-slate-500'}>
                  {item.detectedType}
                </span>
                <span className="w-16 text-right">{item.type === 'blob' ? formatBytes(item.size) : '—'}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
