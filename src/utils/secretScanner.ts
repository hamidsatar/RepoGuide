import { EXCLUDED_DIR_SEGMENTS, SENSITIVE_FILE_PATTERNS, SUPPORTED_EXTENSIONS } from '../lib/constants';

export function isExcludedDirectory(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  return EXCLUDED_DIR_SEGMENTS.some((seg) => lower.startsWith(seg) || lower.includes(`/${seg}`));
}

export function isSensitiveFile(filePath: string): boolean {
  return SENSITIVE_FILE_PATTERNS.some((pattern) => pattern.test(filePath));
}

export function getFileExtension(filePath: string): string {
  const lastDot = filePath.lastIndexOf('.');
  if (lastDot === -1) return '';
  return filePath.slice(lastDot).toLowerCase();
}

export function isSupportedFile(filePath: string): boolean {
  if (isExcludedDirectory(filePath) || isSensitiveFile(filePath)) return false;
  const baseName = filePath.split('/').pop()?.toLowerCase() ?? '';
  if (['dockerfile', 'makefile', 'procfile', 'readme'].includes(baseName)) return true;
  return SUPPORTED_EXTENSIONS.has(getFileExtension(filePath));
}

export function detectFileType(filePath: string): string {
  if (isSensitiveFile(filePath)) return 'Sensitive (excluded)';
  const ext = getFileExtension(filePath);
  switch (ext) {
    case '.py':
      return 'Python';
    case '.js':
    case '.jsx':
    case '.mjs':
    case '.cjs':
      return 'JavaScript';
    case '.ts':
    case '.tsx':
      return 'TypeScript';
    case '.json':
      return 'JSON';
    case '.yml':
    case '.yaml':
      return 'YAML';
    case '.md':
      return 'Markdown';
    case '.toml':
    case '.cfg':
    case '.ini':
      return 'Config';
    case '.html':
      return 'HTML';
    case '.css':
      return 'CSS';
    default:
      return 'Other';
  }
}
