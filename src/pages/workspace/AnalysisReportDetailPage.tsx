import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Database,
  ExternalLink,
  FileCode2,
  FolderTree,
  Layers,
  MessageSquare,
  Network,
  Play,
  Route as RouteIcon,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import {
  deleteAnalysisRecord,
  getAnalysisReportById,
  listReportFileAnalyses,
  updateAnalysisReportMeta,
} from '../../services/analysisService';
import { getRepositoryById } from '../../services/repositoryService';
import { fetchGitHubRepositoryTree } from '../../services/githubService';
import { sanitizeSafeHref, validateOptionalText, validateRequiredText } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { LIMITS } from '../../lib/constants';
import { formatDate } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { StatusLabel } from '../../components/ui/StatusLabel';
import { PageLoader } from '../../components/ui/LoadingState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { RepoFileTree } from '../../components/repo/RepoFileTree';
import type { AnalysisReport, FileAnalysis, GitHubTreeItem, Repository } from '../../types';

type ReportTab =
  | 'overview'
  | 'technologies'
  | 'structure'
  | 'architecture'
  | 'backend'
  | 'onboarding';

const REPORT_TABS: Array<{ key: ReportTab; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'technologies', label: 'Technologies' },
  { key: 'structure', label: 'Folder & Files' },
  { key: 'architecture', label: 'Architecture' },
  { key: 'backend', label: 'API & Database' },
  { key: 'onboarding', label: 'Getting Started' },
];

export function AnalysisReportDetailPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const { user } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [repo, setRepo] = useState<Repository | null>(null);
  const [files, setFiles] = useState<FileAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [openAccordion, setOpenAccordion] = useState<string>('comm');

  const [title, setTitle] = useState('');
  const [personalNotes, setPersonalNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [treeItems, setTreeItems] = useState<GitHubTreeItem[]>([]);
  const [treeTruncated, setTreeTruncated] = useState(false);
  const [treeTotal, setTreeTotal] = useState(0);
  const [treeLoading, setTreeLoading] = useState(false);
  const [treeError, setTreeError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    if (!reportId || !user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getAnalysisReportById(reportId);
      if (!data) {
        setError('Analysis report not found.');
        setReport(null);
        return;
      }
      setReport(data);
      setTitle(data.title);
      setPersonalNotes(data.personalNotes || '');

      const [fileItems, linkedRepo] = await Promise.all([
        listReportFileAnalyses(user.uid, reportId),
        getRepositoryById(data.repositoryId).catch(() => null),
      ]);
      setFiles(fileItems);
      setRepo(linkedRepo);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Unable to load analysis report.'));
    } finally {
      setLoading(false);
    }
  }, [reportId, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleLoadTree = async () => {
    if (!repo) return;
    setTreeLoading(true);
    setTreeError(null);
    try {
      const res = await fetchGitHubRepositoryTree(repo.owner, repo.name, repo.defaultBranch);
      setTreeItems(res.items);
      setTreeTruncated(res.truncated);
      setTreeTotal(res.totalCount);
    } catch (err) {
      setTreeError(err instanceof Error ? err.message : 'Unable to retrieve folder structure.');
    } finally {
      setTreeLoading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !report) return;

    const titleCheck = validateRequiredText(title, 'Report title', LIMITS.TITLE_MAX);
    const notesCheck = validateOptionalText(personalNotes, 'Notes', LIMITS.PERSONAL_NOTES_MAX);
    if (!titleCheck.valid || !notesCheck.valid) {
      notify('error', 'Validation error', titleCheck.error || notesCheck.error);
      return;
    }

    setSaving(true);
    try {
      const updated = await updateAnalysisReportMeta(user.uid, report.reportId, {
        title,
        personalNotes,
      });
      setReport(updated);
      notify('success', 'Changes saved');
    } catch (err) {
      notify('error', 'Save failed', getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !report) return;
    setDeleting(true);
    try {
      await deleteAnalysisRecord(user.uid, report);
      notify('success', 'Report deleted');
      navigate('/analysis');
    } catch (err) {
      notify('error', 'Delete failed', getSafeErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <PageLoader label="Loading report..." />;

  if (error || !report) {
    return (
      <Card className="max-w-md mx-auto my-12 p-8 text-center space-y-4">
        <p className="text-sm text-rose-300">{error || 'Report not found.'}</p>
        <Link to="/analysis">
          <Button variant="secondary" size="sm">Back to Analysis Reports</Button>
        </Link>
      </Card>
    );
  }

  const githubHref = sanitizeSafeHref(repo?.githubUrl);
  const isPending = report.status !== 'completed';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <Link
            to="/analysis"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white mb-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Analysis Reports
          </Link>
          <h1 className="text-2xl font-semibold text-white truncate">{report.title}</h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
            <Link to={`/repositories/${report.repositoryId}`} className="text-blue-400 hover:text-blue-300">
              {report.repositoryName}
            </Link>
            <span aria-hidden="true">·</span>
            <StatusLabel status={report.status} />
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Updated {formatDate(report.updatedAt || report.createdAt)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to={`/assistant?repo=${report.repositoryId}`}>
            <Button variant="secondary" size="sm">
              <MessageSquare className="h-3.5 w-3.5" />
              Ask Assistant
            </Button>
          </Link>
          {githubHref && (
            <a href={githubHref} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                GitHub
              </Button>
            </a>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-rose-400 hover:bg-rose-500/10"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-white/[0.08] overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max" role="tablist" aria-label="Report sections">
          {REPORT_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-blue-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-7">
            <CardHeader>
              <h2 className="text-sm font-semibold text-white">Project Overview</h2>
              <StatusLabel status={report.status} />
            </CardHeader>
            <CardBody className="space-y-4">
              {isPending ? (
                <div className="rounded-xl bg-[#0d1018] border border-white/[0.06] p-5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                    <Sparkles className="h-4 w-4 text-cyan-400" />
                    Automated deep summary is awaiting analysis
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    This report is saved and linked to <span className="text-slate-200">{report.repositoryName}</span>. Once automated code analysis runs, a complete overview will populate here. You can still browse live repository folders and save your own notes right now.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-slate-300 leading-relaxed">{report.summary}</p>
              )}

              {repo?.description && (
                <div className="pt-2">
                  <p className="text-xs font-medium text-slate-500 mb-1">Repository description</p>
                  <p className="text-sm text-slate-300 leading-relaxed">{repo.description}</p>
                </div>
              )}
            </CardBody>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <h2 className="text-sm font-semibold text-white">Report Notes</h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleSave} className="space-y-4">
                <Input
                  label="Report title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <Textarea
                  label="Personal notes"
                  rows={5}
                  value={personalNotes}
                  onChange={(e) => setPersonalNotes(e.target.value)}
                  placeholder="Save key findings, entry points, or reminders..."
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={saving}>
                    Save changes
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === 'technologies' && (
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-white">Programming Languages</h2>
            </CardHeader>
            <CardBody>
              {report.languages && report.languages.length > 0 ? (
                <div className="space-y-2.5">
                  {report.languages.map((lang) => (
                    <div
                      key={lang}
                      className="flex items-center justify-between py-2 border-b border-white/[0.05] last:border-0 text-sm"
                    >
                      <span className="text-slate-100 font-medium">{lang}</span>
                      <span className="text-xs text-slate-500">Detected</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No languages detected yet.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-white">Frameworks &amp; Libraries</h2>
            </CardHeader>
            <CardBody>
              {report.frameworks && report.frameworks.length > 0 ? (
                <div className="space-y-2.5">
                  {report.frameworks.map((fw) => (
                    <div
                      key={fw}
                      className="flex items-center justify-between py-2 border-b border-white/[0.05] last:border-0 text-sm"
                    >
                      <span className="text-slate-100 font-medium">{fw}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 leading-relaxed">
                  Frameworks and package dependencies will appear here after automated analysis completes.
                </p>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === 'structure' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FolderTree className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">Folder Structure</h2>
              </div>
              <Button variant="secondary" size="sm" loading={treeLoading} onClick={() => void handleLoadTree()} disabled={!repo}>
                {treeItems.length > 0 ? 'Refresh tree' : 'Load folder tree'}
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
                  Load the live folder layout from GitHub to explore directories and source files.
                </p>
              ) : (
                <RepoFileTree items={treeItems} truncated={treeTruncated} totalCount={treeTotal} />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-blue-400" />
                <h2 className="text-sm font-semibold text-white">Important Files</h2>
              </div>
            </CardHeader>
            <CardBody>
              {files.length === 0 ? (
                <p className="text-sm text-slate-400 leading-relaxed">
                  Key entry points and file summaries will be listed here once deep analysis finishes.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.05]">
                  {files.map((file) => (
                    <div key={file.fileAnalysisId} className="py-3 space-y-1">
                      <p className="font-mono text-xs text-cyan-300">{file.filePath}</p>
                      <p className="text-sm text-slate-300">{file.summary || file.detectedType}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === 'architecture' && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-violet-400" />
              <h2 className="text-sm font-semibold text-white">Application Architecture</h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-6">
            {report.architectureData?.nodes && report.architectureData.nodes.length > 0 ? (
              <div className="grid sm:grid-cols-3 gap-4">
                {report.architectureData.nodes.map((node) => (
                  <div
                    key={node.id}
                    className="rounded-xl bg-[#0d1018] border border-white/[0.08] p-4 space-y-1"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">{node.type}</p>
                    <p className="text-sm font-medium text-white">{node.label}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#0b0d14] p-10 text-center space-y-3">
                <Layers className="h-6 w-6 text-violet-400 mx-auto" />
                <h3 className="text-base font-semibold text-white">Architecture diagram pending</h3>
                <p className="max-w-md mx-auto text-sm text-slate-400 leading-relaxed">
                  A clean visual diagram showing frontend, backend, services, and data-layer connections will appear here once repository analysis completes.
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {activeTab === 'backend' && (
        <Card className="divide-y divide-white/[0.06]">
          {[
            {
              key: 'comm',
              icon: Network,
              title: 'Backend and Frontend Communication',
              body: 'Details explaining how user interfaces call API endpoints and exchange data will appear after automated analysis completes.',
            },
            {
              key: 'routes',
              icon: RouteIcon,
              title: 'API Routes',
              body: 'Detected HTTP routes, methods, and handler files will be summarized in this section once code analysis runs.',
            },
            {
              key: 'db',
              icon: Database,
              title: 'Database Structure',
              body: 'Detected models, tables, or document collections will be outlined clearly here once analysis is complete.',
            },
          ].map((section) => {
            const Icon = section.icon;
            const expanded = openAccordion === section.key;
            return (
              <div key={section.key}>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(expanded ? '' : section.key)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-sm font-medium text-white">
                    <Icon className="h-4 w-4 text-blue-400" />
                    {section.title}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="px-5 pb-5 text-sm text-slate-400 leading-relaxed">
                    {section.body}
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}

      {activeTab === 'onboarding' && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Play className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">Getting Started Guide</h2>
            </div>
          </CardHeader>
          <CardBody>
            {report.onboardingGuide ? (
              <div className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                {report.onboardingGuide}
              </div>
            ) : (
              <div className="rounded-xl bg-[#0d1018] border border-white/[0.06] p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">Setup guide not generated yet</p>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  Installation steps, required configuration names, and start commands will populate here once automated repository analysis finishes.
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete analysis report?"
        description={`Delete "${report.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
