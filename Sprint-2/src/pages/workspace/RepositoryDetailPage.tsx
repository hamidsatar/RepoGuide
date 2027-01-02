import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import {
  deleteRepositoryCascade,
  getRepositoryById,
  updateRepository,
} from '../../services/repositoryService';
import { createAnalysisRequest } from '../../services/analysisService';
import {
  fetchGitHubRepositoryMetadata,
  fetchGitHubRepositoryTree,
} from '../../services/githubService';
import { sanitizeSafeHref, validateOptionalText } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { LIMITS } from '../../lib/constants';
import { formatCompactNumber, formatDate, truncateSha } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Textarea } from '../../components/ui/Textarea';
import { PageLoader } from '../../components/ui/LoadingState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { RepoFileTree } from '../../components/repo/RepoFileTree';
import type { GitHubTreeItem, Repository } from '../../types';

export function RepositoryDetailPage() {
  const { repositoryId } = useParams<{ repositoryId: string }>();
  const { user } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  const [repo, setRepo] = useState<Repository | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [creatingAnalysis, setCreatingAnalysis] = useState(false);

  const [treeItems, setTreeItems] = useState<GitHubTreeItem[]>([]);
  const [treeTruncated, setTreeTruncated] = useState(false);
  const [treeTotal, setTreeTotal] = useState(0);
  const [treeLoading, setTreeLoading] = useState(false);
  const [treeError, setTreeError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadRepo = useCallback(async () => {
    if (!repositoryId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getRepositoryById(repositoryId);
      if (!data) {
        setError('Repository not found.');
        setRepo(null);
      } else {
        setRepo(data);
        setNotes(data.notes || '');
      }
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Unable to load repository.'));
    } finally {
      setLoading(false);
    }
  }, [repositoryId]);

  useEffect(() => {
    void loadRepo();
  }, [loadRepo]);

  const handleLoadTree = async () => {
    if (!repo) return;
    setTreeLoading(true);
    setTreeError(null);
    try {
      const result = await fetchGitHubRepositoryTree(repo.owner, repo.name, repo.defaultBranch);
      setTreeItems(result.items);
      setTreeTruncated(result.truncated);
      setTreeTotal(result.totalCount);
    } catch (err) {
      setTreeError(err instanceof Error ? err.message : 'Unable to load repository structure.');
    } finally {
      setTreeLoading(false);
    }
  };

  const handleRefreshGitHub = async () => {
    if (!repo || !user) return;
    setRefreshing(true);
    try {
      const fresh = await fetchGitHubRepositoryMetadata(repo.githubUrl);
      const updated = await updateRepository(user.uid, repo.repositoryId, {
        description: fresh.description,
        primaryLanguage: fresh.primaryLanguage,
        defaultBranch: fresh.defaultBranch,
        latestCommitSha: fresh.latestCommitSha,
        starsCount: fresh.starsCount,
        forksCount: fresh.forksCount,
        openIssuesCount: fresh.openIssuesCount,
        topics: fresh.topics,
      });
      setRepo(updated);
      notify('success', 'Repository updated', 'Latest information retrieved from GitHub.');
    } catch (err) {
      notify('error', 'Unable to refresh', getSafeErrorMessage(err));
    } finally {
      setRefreshing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!repo || !user) return;
    setCreatingAnalysis(true);
    try {
      const { report } = await createAnalysisRequest({
        userId: user.uid,
        repository: repo,
        scope: 'full',
        title: `${repo.name} — Full Analysis`,
        initialStatus: 'queued',
      });
      notify('success', 'Analysis created', 'Opening your new analysis report.');
      navigate(`/analysis/reports/${report.reportId}`);
    } catch (err) {
      notify('error', 'Unable to start analysis', getSafeErrorMessage(err));
    } finally {
      setCreatingAnalysis(false);
    }
  };

  const handleSaveNotes = async (e: FormEvent) => {
    e.preventDefault();
    if (!repo || !user) return;
    const notesCheck = validateOptionalText(notes, 'Notes', LIMITS.NOTES_MAX);
    if (!notesCheck.valid) {
      notify('error', 'Notes too long', notesCheck.error);
      return;
    }

    setSaving(true);
    try {
      const updated = await updateRepository(user.uid, repo.repositoryId, { notes });
      setRepo(updated);
      notify('success', 'Notes saved');
    } catch (err) {
      notify('error', 'Unable to save notes', getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!repo || !user) return;
    setDeleting(true);
    try {
      await deleteRepositoryCascade(user.uid, repo);
      notify('success', 'Repository deleted');
      navigate('/repositories');
    } catch (err) {
      notify('error', 'Delete failed', getSafeErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <PageLoader label="Loading repository..." />;

  if (error || !repo) {
    return (
      <Card className="max-w-md mx-auto my-12 p-8 text-center space-y-4">
        <p className="text-sm text-rose-300">{error || 'Repository not found.'}</p>
        <Link to="/repositories">
          <Button variant="secondary" size="sm">Back to My Repositories</Button>
        </Link>
      </Card>
    );
  }

  const safeHref = sanitizeSafeHref(repo.githubUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div>
          <Link
            to="/repositories"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            My Repositories
          </Link>
          <h1 className="text-2xl font-semibold text-white">
            {repo.owner} / {repo.name}
          </h1>
          {repo.description && (
            <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">{repo.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" loading={creatingAnalysis} onClick={() => void handleAnalyze()}>
            <Sparkles className="h-3.5 w-3.5" />
            Analyze Repository
          </Button>
          <Button variant="secondary" size="sm" loading={refreshing} onClick={() => void handleRefreshGitHub()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          {safeHref && (
            <a href={safeHref} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                GitHub
              </Button>
            </a>
          )}
        </div>
      </div>

      {/* Compact Repository Details Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Primary language', value: repo.primaryLanguage || '—' },
          { label: 'Default branch', value: repo.defaultBranch, mono: true },
          { label: 'Stars / Forks', value: `${formatCompactNumber(repo.starsCount)} / ${formatCompactNumber(repo.forksCount)}` },
          { label: 'Revision', value: truncateSha(repo.latestCommitSha), mono: true },
        ].map((item) => (
          <div key={item.label} className="rounded-xl bg-[#11141d] border border-white/[0.07] p-4">
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className={`mt-1.5 text-sm font-medium text-white tabular-nums ${item.mono ? 'font-mono text-xs' : ''}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-8">
          <CardHeader>
            <div>
              <h2 className="text-sm font-semibold text-white">Folder Structure</h2>
              <p className="text-xs text-slate-400 mt-0.5">Preview files safely retrieved from GitHub.</p>
            </div>
            <Button variant="secondary" size="sm" loading={treeLoading} onClick={() => void handleLoadTree()}>
              {treeItems.length > 0 ? 'Reload files' : 'Browse files'}
            </Button>
          </CardHeader>
          <CardBody>
            {treeError && (
              <div className="mb-4 rounded-lg bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 text-sm text-rose-300">
                {treeError}
              </div>
            )}
            {treeItems.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">
                Select <strong className="text-slate-200">Browse files</strong> to explore this repository&apos;s folder layout.
              </p>
            ) : (
              <RepoFileTree items={treeItems} truncated={treeTruncated} totalCount={treeTotal} />
            )}
          </CardBody>
        </Card>

        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-white">Personal Notes</h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleSaveNotes} className="space-y-4">
                <Textarea
                  rows={5}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Write notes about key files or modules..."
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={saving}>
                    Save notes
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white">Remove repository</p>
                <p className="text-xs text-slate-500 mt-0.5">Added {formatDate(repo.createdAt)}</p>
              </div>
              <Button variant="ghost" size="sm" className="text-rose-400 hover:bg-rose-500/10" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete repository?"
        description={`Delete ${repo.owner}/${repo.name} along with all associated analysis reports and conversations?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
