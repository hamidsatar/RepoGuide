import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, FileBarChart2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useRepositories } from '../../hooks/useRepositories';
import { useAnalyses } from '../../hooks/useAnalyses';
import { useNotifications } from '../../hooks/useNotifications';
import { createAnalysisRequest, deleteAnalysisRecord } from '../../services/analysisService';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { validateRequiredText } from '../../lib/validators';
import { ANALYSIS_SCOPE_OPTIONS, LIMITS } from '../../lib/constants';
import { matchesDateFilter } from '../../utils/dateFilters';
import { formatDate } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FilterBar } from '../../components/ui/FilterBar';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { Table, TBody, TD, TH, THead, TR } from '../../components/ui/Table';
import { StatusLabel } from '../../components/ui/StatusLabel';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingRows } from '../../components/ui/LoadingState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import type { AnalysisReport, AnalysisScope, DateFilterOption } from '../../types';

export function AnalysisHistoryPage() {
  const { user } = useAuth();
  const { repositories } = useRepositories();
  const { reports, loading, error, reload } = useAnalyses();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('all');
  const [targetDelete, setTargetDelete] = useState<AnalysisReport | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [newOpen, setNewOpen] = useState(false);
  const [newRepoId, setNewRepoId] = useState('');
  const [newScope, setNewScope] = useState<AnalysisScope>('full');
  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const openNewModal = () => {
    const firstRepo = repositories[0];
    if (firstRepo) {
      setNewRepoId(firstRepo.repositoryId);
      setNewTitle(`${firstRepo.name} — Full Analysis`);
    }
    setNewOpen(true);
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reports.filter((r) => {
      const matchesSearch =
        !term ||
        r.title.toLowerCase().includes(term) ||
        r.repositoryName.toLowerCase().includes(term);
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const matchesDate = matchesDateFilter(r.createdAt, dateFilter);
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [reports, search, statusFilter, dateFilter]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const repo = repositories.find((r) => r.repositoryId === newRepoId);
    if (!repo) {
      notify('error', 'Select a repository', 'Add a repository before creating a report.');
      return;
    }
    const check = validateRequiredText(newTitle, 'Report title', LIMITS.TITLE_MAX);
    if (!check.valid) {
      notify('error', 'Invalid title', check.error);
      return;
    }
    setCreating(true);
    try {
      const { report } = await createAnalysisRequest({
        userId: user.uid,
        repository: repo,
        scope: newScope,
        title: newTitle,
        initialStatus: 'queued',
      });
      setNewOpen(false);
      await reload();
      notify('success', 'Report created', 'Opening your analysis report.');
      navigate(`/analysis/reports/${report.reportId}`);
    } catch (err) {
      notify('error', 'Unable to create report', getSafeErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !targetDelete) return;
    setDeleting(true);
    try {
      await deleteAnalysisRecord(user.uid, targetDelete);
      notify('success', 'Report deleted');
      setTargetDelete(null);
      await reload();
    } catch (err) {
      notify('error', 'Delete failed', getSafeErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Analysis Reports</h1>
          <p className="mt-1 text-sm text-slate-400">
            Open structured reports to review repository architecture, stack, files, and onboarding notes.
          </p>
        </div>
        {repositories.length > 0 ? (
          <Button size="sm" onClick={openNewModal}>
            <Plus className="h-4 w-4" />
            New Analysis
          </Button>
        ) : (
          <Link to="/repositories/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Repository
            </Button>
          </Link>
        )}
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search reports by title or repository..."
      >
        <div className="w-40">
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'queued', label: 'In queue' },
              { value: 'pending', label: 'Awaiting analysis' },
              { value: 'processing', label: 'Analyzing' },
              { value: 'completed', label: 'Completed' },
              { value: 'failed', label: 'Failed' },
            ]}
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
      </FilterBar>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <Card>
        {loading ? (
          <LoadingRows count={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileBarChart2}
            title={reports.length === 0 ? 'No analysis reports yet' : 'No matching reports'}
            description={
              reports.length === 0
                ? 'Start analyzing a GitHub repository to generate your first structured report.'
                : 'Try adjusting your search or filter selections.'
            }
            action={
              reports.length === 0 ? (
                repositories.length > 0 ? (
                  <Button size="sm" onClick={openNewModal}>
                    Create first report
                  </Button>
                ) : (
                  <Link to="/repositories/new">
                    <Button size="sm">Add a repository</Button>
                  </Link>
                )
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                    setDateFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Report</TH>
                <TH>Repository</TH>
                <TH>Status</TH>
                <TH>Created</TH>
                <TH className="text-right">Action</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((report) => (
                <TR key={report.reportId}>
                  <TD className="max-w-sm">
                    <Link
                      to={`/analysis/reports/${report.reportId}`}
                      className="font-medium text-white hover:text-blue-400 transition-colors block truncate"
                    >
                      {report.title}
                    </Link>
                  </TD>
                  <TD className="text-xs text-slate-400 whitespace-nowrap">{report.repositoryName}</TD>
                  <TD>
                    <StatusLabel status={report.status} />
                  </TD>
                  <TD className="text-xs text-slate-400 whitespace-nowrap tabular-nums">
                    {formatDate(report.createdAt)}
                  </TD>
                  <TD className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <Link
                        to={`/analysis/reports/${report.reportId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                      >
                        Open
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setTargetDelete(report)}
                        aria-label={`Delete ${report.title}`}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New Analysis Report"
        description="Choose a saved repository to create a structured report."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Select
            label="Repository"
            value={newRepoId}
            onChange={(e) => {
              const id = e.target.value;
              setNewRepoId(id);
              const found = repositories.find((r) => r.repositoryId === id);
              if (found) setNewTitle(`${found.name} — Full Analysis`);
            }}
            options={repositories.map((r) => ({
              value: r.repositoryId,
              label: `${r.owner} / ${r.name}`,
            }))}
          />
          <Select
            label="Focus area"
            value={newScope}
            onChange={(e) => setNewScope(e.target.value as AnalysisScope)}
            options={ANALYSIS_SCOPE_OPTIONS}
          />
          <Input
            label="Report title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g., Architecture & routing review"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create report
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(targetDelete)}
        title="Delete report?"
        description={
          targetDelete ? `Are you sure you want to delete "${targetDelete.title}"?` : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
