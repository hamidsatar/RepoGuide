import { GITHUB_URL_PATTERN } from '../lib/constants';

export interface ParsedGitHubRepo {
  owner: string;
  name: string;
  canonicalUrl: string;
}

/**
 * Normalize and validate a public GitHub repository URL strictly (SEC-09).
 * Rejects arbitrary schemes, local/private hosts, query tricks, and deep paths.
 */
export function parseGitHubRepoUrl(rawUrl: string): ParsedGitHubRepo | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  const trimmed = rawUrl.trim();
  if (/^(javascript|data|file|ftp|blob):/i.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.hostname.toLowerCase() !== 'github.com') return null;
  if (parsed.username || parsed.password || parsed.port) return null;

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length !== 2) return null;

  const owner = segments[0];
  const rawName = segments[1].replace(/\.git$/i, '');

  if (!owner || !rawName || owner === '.' || owner === '..' || rawName === '.' || rawName === '..') {
    return null;
  }

  const canonicalUrl = `https://github.com/${owner}/${rawName}`;
  if (!GITHUB_URL_PATTERN.test(canonicalUrl)) return null;

  return { owner, name: rawName, canonicalUrl };
}
