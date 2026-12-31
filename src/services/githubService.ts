import { LIMITS } from '../lib/constants';
import { parseGitHubRepoUrl } from '../utils/githubUrl';
import { detectFileType, isSensitiveFile, isSupportedFile } from '../utils/secretScanner';
import type { GitHubRepoMetadata, GitHubTreeItem } from '../types';

const GITHUB_API_BASE = 'https://api.github.com';

async function githubFetch(path: string): Promise<Response> {
  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    if (remaining === '0') {
      throw new Error('GitHub API rate limit reached. Please wait a few minutes and retry.');
    }
    throw new Error('GitHub API denied the request. Please verify the repository is public and retry.');
  }

  if (response.status === 404) {
    throw new Error('Public GitHub repository not found. Private repositories are not supported in this version.');
  }

  if (!response.ok) {
    throw new Error(`Unable to fetch metadata from GitHub right now (HTTP ${response.status}).`);
  }

  return response;
}

/**
 * Retrieve real public GitHub repository metadata and latest default-branch commit SHA
 * for provenance tracking (FR-06, FR-07, SEC-09, SEC-15, SEC-18).
 */
export async function fetchGitHubRepositoryMetadata(rawUrl: string): Promise<GitHubRepoMetadata> {
  const parsed = parseGitHubRepoUrl(rawUrl);
  if (!parsed) {
    throw new Error('Enter a valid public GitHub repository URL (https://github.com/owner/repository).');
  }

  const repoRes = await githubFetch(`/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.name)}`);
  const repoJson = (await repoRes.json()) as {
    private?: boolean;
    owner?: { login?: string };
    name?: string;
    description?: string | null;
    language?: string | null;
    default_branch?: string;
    stargazers_count?: number;
    forks_count?: number;
    open_issues_count?: number;
    topics?: string[];
  };

  if (repoJson.private) {
    throw new Error('Only public GitHub repositories are supported in this release.');
  }

  const defaultBranch = (repoJson.default_branch || 'main').slice(0, LIMITS.BRANCH_MAX);
  let latestCommitSha = '';

  try {
    const commitRes = await githubFetch(
      `/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.name)}/commits/${encodeURIComponent(defaultBranch)}`
    );
    const commitJson = (await commitRes.json()) as { sha?: string };
    if (typeof commitJson.sha === 'string') {
      latestCommitSha = commitJson.sha.slice(0, LIMITS.SHA_MAX);
    }
  } catch {
    // Non-fatal: repository might be empty or rate-limited on commit endpoint
    latestCommitSha = '';
  }

  return {
    githubUrl: parsed.canonicalUrl,
    owner: (repoJson.owner?.login || parsed.owner).slice(0, LIMITS.OWNER_MAX),
    name: (repoJson.name || parsed.name).slice(0, LIMITS.REPO_NAME_MAX),
    description: (repoJson.description || '').slice(0, LIMITS.REPO_DESC_MAX),
    primaryLanguage: (repoJson.language || 'Unknown').slice(0, LIMITS.LANGUAGE_MAX),
    defaultBranch,
    latestCommitSha,
    starsCount: typeof repoJson.stargazers_count === 'number' ? repoJson.stargazers_count : 0,
    forksCount: typeof repoJson.forks_count === 'number' ? repoJson.forks_count : 0,
    openIssuesCount: typeof repoJson.open_issues_count === 'number' ? repoJson.open_issues_count : 0,
    topics: Array.isArray(repoJson.topics)
      ? repoJson.topics.filter((t): t is string => typeof t === 'string').slice(0, LIMITS.TOPICS_MAX)
      : [],
    isPrivate: Boolean(repoJson.private),
  };
}

/**
 * Retrieve bounded repository directory tree from GitHub REST API and classify
 * supported vs excluded/sensitive files (FR-08, FR-09, SEC-11).
 */
export async function fetchGitHubRepositoryTree(
  owner: string,
  name: string,
  branch: string
): Promise<{ items: GitHubTreeItem[]; truncated: boolean; totalCount: number }> {
  const res = await githubFetch(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git/trees/${encodeURIComponent(branch)}?recursive=1`
  );
  const data = (await res.json()) as {
    truncated?: boolean;
    tree?: Array<{ path?: string; type?: string; size?: number; sha?: string }>;
  };

  const rawTree = Array.isArray(data.tree) ? data.tree : [];
  const items: GitHubTreeItem[] = rawTree
    .filter((entry) => typeof entry.path === 'string' && (entry.type === 'blob' || entry.type === 'tree'))
    .slice(0, LIMITS.MAX_TREE_ITEMS_DISPLAY)
    .map((entry) => {
      const path = entry.path as string;
      const isSensitive = isSensitiveFile(path);
      const supported = entry.type === 'blob' ? isSupportedFile(path) : false;
      return {
        path,
        type: entry.type as 'blob' | 'tree',
        size: entry.size,
        sha: entry.sha || '',
        isSupported: supported,
        isSensitive,
        detectedType: entry.type === 'tree' ? 'Directory' : detectFileType(path),
      };
    });

  return {
    items,
    truncated: Boolean(data.truncated) || rawTree.length > LIMITS.MAX_TREE_ITEMS_DISPLAY,
    totalCount: rawTree.length,
  };
}
