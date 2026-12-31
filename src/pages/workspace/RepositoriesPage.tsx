import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, FolderGit2, LayoutGrid, List, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useRepositories } from '../../hooks/useRepositories';
import { useAnalyses } from '../../hooks/useAnalyses';
import { useNotifications } from '../../hooks/useNotifications';
import { deleteRepositoryCascade } from '../../services/repositoryService';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { sanitizeSafeHref } from '../../lib/validators';
import { matchesDateFilter } from '../../utils/dateFilters';
import { formatDate } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FilterBar } from '../../components/ui/FilterBar';
import { Select } from '../../components/ui/Select';
import { Table, TBody, TD, TH, THead, TR } from '../../components/ui/Table';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingRows } from '../../components/ui/LoadingState';
import { StatusLabel } from '../../components/ui/StatusLabel';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import type { AnalysisReport, DateFilterOption, Repository } from '../../types';

export function RepositoriesPage() {
  const { user } = useAuth();
  const { repositories, loading, error, reload } = useRepositories();
  const { reports } = useAnalyses();
  const { notify } = useNotifications();

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('all');
  const [targetDelete, setTargetDelete] = useState<Repository | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Map each repository to its latest saved analysis report
  const latestReportByRepo = useMemo(() => {
    const map = new Map<string, AnalysisReport>();
    for (const report of reports) {
      if (!map.has(report.repositoryId)) {
        map.set(report.repositoryId, report);
      }
    }
    return map;
  }, [reports]);

  const languageOptions = useMemo(() => {
    const langs = Array.from(
      new Set(repositories.map((r) => r.primaryLanguage).filter((l): l is string => Boolean(l && l !== 'Unknown')))
    ).sort();
    return [{ value: 'all', label: 'All languages' }, ...langs.map((l) => ({ value: l, label: l }))];
  }, [repositories]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return repositories.filter((repo) => {
      const matchesSearch =
        !term ||
        repo.name.toLowerCase().includes(term) ||
        repo.owner.toLowerCase().includes(term);
      const matchesLang =
        languageFilter === 'all' || (repo.primaryLanguage || '') === languageFilter;
      const matchesDate = matchesDateFilter(repo.createdAt, dateFilter);
      return matchesSearch && matchesLang && matchesDate;
    });
  }, [repositories, search, languageFilter, dateFilter]);

  const handleConfirmDelete = async () => {
    if (!user || !targetDelete) return;
    setDeleting(true);
    try {
      await deleteRepositoryCascade(user.uid, targetDelete);
      notify('success', 'Repository deleted', `${targetDelete.owner}/${targetDelete.name} was removed.`);
      setTargetDelete(null);
      await reload();
    } catch (err) {
      notify('error', 'Unable to delete repository', getSafeErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">My Repositories</h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse your saved GitHub repositories and open their latest analysis reports.
          </p>
        </div>
        <Link to="/repositories/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            Add Repository
          </Button>
        </Link>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by repository name or owner..."
      >
        <div className="w-40">
          <Select
            aria-label="Filter by language"
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            options={languageOptions}
          />
        </div>
        <div className="w-36">
          <Select
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateFilterOption)}
            options={[
              { value: 'all', label: 'Any date' },
              { value: '7d', label: 'Last 7 days' },
              { value: '30d', label: 'Last 30 days' },
              { value: '90d', label: 'Last 90 days' },
            ]}
          />
        </div>
        <div className="inline-flex items-center p-1 rounded-lg bg-[#0d1018] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Card view"
            className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              viewMode === 'grid' ? 'bg-white/[0.1] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="Table view"
            className={`h-8 w-8 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              viewMode === 'table' ? 'bg-white/[0.1] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </FilterBar>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <Card>
          <LoadingRows count={5} />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderGit2}
            title={repositories.length === 0 ? 'No repositories yet' : 'No matching repositories'}
            description={
              repositories.length === 0
                ? 'Add a public GitHub repository URL to inspect its structure and create analysis reports.'
                : 'Try adjusting your search or filter selections.'
            }
            action={
              repositories.length === 0 ? (
                <Link to="/repositories/new">
                  <Button size="sm">Add First Repository</Button>
                </Link>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setLanguageFilter('all');
                    setDateFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((repo) => {
            const latestReport = latestReportByRepo.get(repo.repositoryId);
            const safeHref = sanitizeSafeHref(repo.githubUrl);

            return (
              <div
                key={repo.repositoryId}
                className="rounded-xl bg-[#11141d] border border-white/[0.07] p-5 flex flex-col justify-between gap-5 hover:border-white/[0.14] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/repositories/${repo.repositoryId}`}
                        className="text-[15px] font-semibold text-white hover:text-blue-400 transition-colors block truncate"
                      >
                        {repo.name}
                      </Link>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{repo.owner}</p>
                    </div>
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${repo.name} on GitHub`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-100 hover:bg-white/[0.05] transition-colors shrink-0"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    {repo.primaryLanguage && repo.primaryLanguage !== 'Unknown' && (
                      <>
                        <span className="text-slate-300">{repo.primaryLanguage}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <StatusLabel status={latestReport?.status || 'none'} />
                  </div>

                  <p className="text-xs text-slate-500 tabular-nums">
                    {latestReport
                      ? `Last analyzed ${formatDate(latestReport.updatedAt || latestReport.createdAt)}`
                      : `Added ${formatDate(repo.createdAt)}`}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <Link
                    to={
                      latestReport
                        ? `/analysis/reports/${latestReport.reportId}`
                        : `/repositories/${repo.repositoryId}`
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    {latestReport ? 'View analysis' : 'Open details'}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setTargetDelete(repo)}
                    aria-label={`Delete ${repo.name}`}
                    className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <Table>
            <THead>
              <TR>
                <TH>Repository</TH>
                <TH>Owner</TH>
                <TH>Language</TH>
                <TH>Status</TH>
                <TH>Last analyzed</TH>
                <TH className="text-right">Action</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((repo) => {
                const latestReport = latestReportByRepo.get(repo.repositoryId);
                const safeHref = sanitizeSafeHref(repo.githubUrl);
                return (
                  <TR key={repo.repositoryId}>
                    <TD className="font-medium text-white">
                      <Link
                        to={`/repositories/${repo.repositoryId}`}
                        className="hover:text-blue-400 transition-colors"
                      >
                        {repo.name}
                      </Link>
                    </TD>
                    <TD className="text-xs text-slate-400">{repo.owner}</TD>
                    <TD className="text-xs text-slate-300">
                      {repo.primaryLanguage && repo.primaryLanguage !== 'Unknown'
                        ? repo.primaryLanguage
                        : '—'}
                    </TD>
                    <TD>
                      <StatusLabel status={latestReport?.status || 'none'} />
                    </TD>
                    <TD className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {latestReport
                        ? formatDate(latestReport.updatedAt || latestReport.createdAt)
                        : '—'}
                    </TD>
                    <TD className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <Link
                          to={
                            latestReport
                              ? `/analysis/reports/${latestReport.reportId}`
                              : `/repositories/${repo.repositoryId}`
                          }
                          className="text-xs font-medium text-blue-400 hover:text-blue-300"
                        >
                          {latestReport ? 'View analysis' : 'Details'}
                        </Link>
                        {safeHref && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${repo.name} on GitHub`}
                            className="text-slate-500 hover:text-white"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setTargetDelete(repo)}
                          aria-label={`Delete ${repo.name}`}
                          className="text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(targetDelete)}
        title="Delete repository?"
        description={
          targetDelete
            ? `Are you sure you want to delete ${targetDelete.owner}/${targetDelete.name} and its saved reports and conversations?`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
