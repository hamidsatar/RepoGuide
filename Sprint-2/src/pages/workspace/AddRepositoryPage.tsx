import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Search, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { fetchGitHubRepositoryMetadata } from '../../services/githubService';
import { createRepository } from '../../services/repositoryService';
import { createAnalysisRequest } from '../../services/analysisService';
import { sanitizeSafeHref, validateGitHubUrlFormat, validateOptionalText } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { LIMITS } from '../../lib/constants';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import type { GitHubRepoMetadata } from '../../types';

export function AddRepositoryPage() {
  const { user } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  const [githubUrl, setGithubUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [urlError, setUrlError] = useState<string | undefined>();
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<GitHubRepoMetadata | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateGitHubUrlFormat(githubUrl);
    if (!check.valid) {
      setUrlError(check.error);
      setPreview(null);
      return;
    }

    setUrlError(undefined);
    setFetchError(null);
    setFetching(true);
    try {
      const metadata = await fetchGitHubRepositoryMetadata(githubUrl);
      setPreview(metadata);
      setGithubUrl(metadata.githubUrl);
    } catch (err) {
      setPreview(null);
      setFetchError(err instanceof Error ? err.message : 'Unable to access repository. Please try again.');
    } finally {
      setFetching(false);
    }
  };

  const handleSave = async (startAnalysis: boolean) => {
    if (!user || !preview) return;
    const notesCheck = validateOptionalText(notes, 'Notes', LIMITS.NOTES_MAX);
    if (!notesCheck.valid) {
      notify('error', 'Notes too long', notesCheck.error);
      return;
    }

    setSaving(true);
    try {
      const saved = await createRepository(user.uid, preview, notes);
      if (startAnalysis) {
        const { report } = await createAnalysisRequest({
          userId: user.uid,
          repository: saved,
          scope: 'full',
          title: `${saved.name} — Full Analysis`,
          personalNotes: notes,
          initialStatus: 'queued',
        });
        notify('success', 'Repository saved', 'Your analysis report has been created.');
        navigate(`/analysis/reports/${report.reportId}`);
      } else {
        notify('success', 'Repository saved', `${saved.owner}/${saved.name} added to My Repositories.`);
        navigate(`/repositories/${saved.repositoryId}`);
      }
    } catch (err) {
      notify('error', 'Could not save repository', getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const previewHref = sanitizeSafeHref(preview?.githubUrl);

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link
          to="/repositories"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Repositories
        </Link>
        <h1 className="text-2xl font-semibold text-white">Add Repository</h1>
        <p className="mt-1 text-sm text-slate-400">
          Enter a public GitHub URL to verify and save the repository.
        </p>
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleLookup} className="space-y-4" noValidate>
            <Input
              label="GitHub repository URL"
              type="url"
              value={githubUrl}
              onChange={(e) => {
                setGithubUrl(e.target.value);
                if (urlError) setUrlError(undefined);
              }}
              error={urlError}
              placeholder="https://github.com/owner/repository"
            />
            {fetchError && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 text-sm text-rose-300">
                {fetchError}
              </div>
            )}
            <div className="flex justify-end">
              <Button type="submit" loading={fetching}>
                <Search className="h-4 w-4" />
                Look up repository
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {preview && (
        <Card>
          <CardHeader>
            <div>
              <h2 className="text-sm font-semibold text-white">
                {preview.owner} / {preview.name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {preview.primaryLanguage} · Default branch {preview.defaultBranch}
              </p>
            </div>
            {previewHref && (
              <a
                href={previewHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
              >
                GitHub
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </CardHeader>
          <CardBody className="space-y-5">
            {preview.description && (
              <p className="text-sm text-slate-300 leading-relaxed">{preview.description}</p>
            )}

            <Textarea
              label="Notes (optional)"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What would you like to understand about this project?"
            />

            <div className="flex flex-wrap justify-end gap-2.5">
              <Button variant="secondary" onClick={() => void handleSave(false)} disabled={saving}>
                Save only
              </Button>
              <Button onClick={() => void handleSave(true)} loading={saving}>
                <Sparkles className="h-4 w-4" />
                Save &amp; Analyze
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
