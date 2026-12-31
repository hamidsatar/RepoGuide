import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, FolderGit2, GitBranch, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useRepositories } from '../../hooks/useRepositories';
import { useAnalyses } from '../../hooks/useAnalyses';
import { useNotifications } from '../../hooks/useNotifications';
import { listUserActivity } from '../../services/activityService';
import { fetchGitHubRepositoryMetadata } from '../../services/githubService';
import { createRepository } from '../../services/repositoryService';
import { createAnalysisRequest } from '../../services/analysisService';
import { validateGitHubUrlFormat } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingRows } from '../../components/ui/LoadingState';
import { StatusLabel } from '../../components/ui/StatusLabel';
import { formatRelativeTime } from '../../utils/formatters';
import type { ActivityHistory } from '../../types';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { repositories, loading: reposLoading, reload: reloadRepos } = useRepositories();
  const { jobs, reports, loading: analysesLoading, reload: reloadAnalyses } = useAnalyses();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  const [repoUrl, setRepoUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const [activity, setActivity] = useState<ActivityHistory[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setActivityLoading(true);
    listUserActivity(user.uid, 8)
      .then((items) => {
        if (active) setActivity(items);
      })
      .catch(() => {
        if (active) setActivity([]);
      })
      .finally(() => {
        if (active) setActivityLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const completedCount = jobs.filter((j) => j.status === 'completed').length;
  const inProgressCount = jobs.filter(
    (j) => j.status === 'queued' || j.status === 'pending' || j.status === 'processing'
  ).length;
  const failedCount = jobs.filter((j) => j.status === 'failed').length;
  const statsLoading = reposLoading || analysesLoading;

  const firstName = (profile?.name || user?.displayName || 'Developer').split(' ')[0];

  const handleQuickAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const check = validateGitHubUrlFormat(repoUrl);
    if (!check.valid) {
      setUrlError(check.error || 'Enter a valid public GitHub repository URL.');
      return;
    }

    setUrlError(null);
    setAnalyzing(true);
    try {
      const metadata = await fetchGitHubRepositoryMetadata(repoUrl);

      let targetRepo = repositories.find(
        (r) => r.githubUrl.toLowerCase() === metadata.githubUrl.toLowerCase()
      );
      if (!targetRepo) {
        targetRepo = await createRepository(user.uid, metadata);
      }

      const { report } = await createAnalysisRequest({
        userId: user.uid,
        repository: targetRepo,
        scope: 'full',
        title: `${targetRepo.name} — Full Analysis`,
        initialStatus: 'queued',
      });

      await Promise.all([reloadRepos(), reloadAnalyses()]);
      setRepoUrl('');
      notify('success', 'Repository added', 'Analysis report created and ready to review.');
      navigate(`/analysis/reports/${report.reportId}`);
    } catch (err) {
      setUrlError(getSafeErrorMessage(err, 'Unable to access repository. Please check the URL and try again.'));
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Analyze Hero */}
      <section className="rounded-2xl bg-gradient-to-b from-[#131724] to-[#0f121a] border border-white/[0.08] p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-2xl sm:text-[28px] font-semibold text-white tracking-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-400 leading-relaxed">
            Paste a public GitHub repository URL below to retrieve its structure and create a structured analysis report.
          </p>
        </div>

        <form onSubmit={handleQuickAnalyze} className="mt-6 max-w-3xl space-y-2" noValidate>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <GitBranch
                className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => {
                  setRepoUrl(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://github.com/owner/repository"
                aria-label="GitHub repository URL"
                className="w-full h-11 rounded-xl bg-[#0a0c12] pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 border border-white/[0.1] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
            </div>
            <Button type="submit" size="lg" loading={analyzing} className="h-11 rounded-xl px-5">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Analyze Repository
            </Button>
          </div>
          {urlError && <p className="text-xs text-rose-400 pl-1">{urlError}</p>}
        </form>

        {/* Simple How It Works Strip */}
        <div className="mt-7 pt-6 border-t border-white/[0.06] grid sm:grid-cols-3 gap-5 text-xs">
          <div className="space-y-1">
            <p className="font-medium text-slate-200">1. Add a GitHub link</p>
            <p className="text-slate-500 leading-relaxed">
              Submit any public repository URL for safe inspection.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-medium text-slate-200">2. Explore the report</p>
            <p className="text-slate-500 leading-relaxed">
              Review technologies, folder layout, architecture, and setup sections.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-medium text-slate-200">3. Use AI Assistant</p>
            <p className="text-slate-500 leading-relaxed">
              Track questions and code notes tied directly to repository files.
            </p>
          </div>
        </div>
      </section>

      {/* Compact Real Statistics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total repositories', value: repositories.length, to: '/repositories', accent: 'text-white' },
          { label: 'Completed analyses', value: completedCount, to: '/analysis', accent: 'text-emerald-300' },
          { label: 'Analyses in progress', value: inProgressCount, to: '/analysis', accent: 'text-cyan-300' },
          { label: 'Failed analyses', value: failedCount, to: '/analysis', accent: 'text-rose-300' },
        ].map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            className="rounded-xl bg-[#11141d] border border-white/[0.07] p-5 hover:border-white/[0.14] transition-colors block"
          >
            <p className="text-xs text-slate-400">{stat.label}</p>
            <p className={`mt-2 text-2xl font-semibold tabular-nums ${stat.accent}`}>
              {statsLoading ? '—' : stat.value}
            </p>
          </Link>
        ))}
      </section>

      {/* Main Split: Recently Analyzed & Recent Activity */}
      <section className="grid lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <CardHeader>
            <h2 className="text-sm font-semibold text-white">Recently analyzed repositories</h2>
            <Link
              to="/analysis"
              className="text-xs text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          {analysesLoading ? (
            <LoadingRows count={4} />
          ) : reports.length === 0 ? (
            <EmptyState
              icon={FolderGit2}
              title="No analyses yet"
              description="Paste a public GitHub URL above to analyze your first repository and view its structured report here."
            />
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {reports.slice(0, 6).map((report) => (
                <Link
                  key={report.reportId}
                  to={`/analysis/reports/${report.reportId}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-white/[0.025] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{report.repositoryName}</p>
                    <p className="mt-0.5 text-xs text-slate-400 truncate">
                      {report.title} · {formatRelativeTime(report.updatedAt || report.createdAt)}
                    </p>
                  </div>
                  <StatusLabel status={report.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="text-sm font-semibold text-white">Recent activity</h2>
          </CardHeader>
          {activityLoading ? (
            <LoadingRows count={4} />
          ) : activity.length === 0 ? (
            <CardBody className="py-10 text-center">
              <p className="text-sm text-slate-400">Your recent repository and report updates will appear here.</p>
            </CardBody>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {activity.map((item) => (
                <div key={item.activityId} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-slate-200 truncate">
                      {item.summary || item.action.replace(/_/g, ' ')}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 capitalize">
                      {item.entityType === 'analysisJob'
                        ? 'Analysis'
                        : item.entityType === 'analysisReport'
                          ? 'Report'
                          : item.entityType}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
