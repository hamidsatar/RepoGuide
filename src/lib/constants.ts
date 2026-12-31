/**
 * Validation constants and regex patterns synchronized verbatim with firebase-blueprint.json
 * and firestore.rules so client validation and database enforcement never drift.
 */

export const BOOTSTRAPPED_ADMIN_EMAIL = '70202973@student.uol.edu.pk';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const GITHUB_URL_PATTERN = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 120,
  EMAIL_MIN: 3,
  EMAIL_MAX: 254,
  PHOTO_URL_MAX: 500,
  BIO_MAX: 400,
  GITHUB_USERNAME_MAX: 64,
  GITHUB_URL_MIN: 19,
  GITHUB_URL_MAX: 300,
  OWNER_MAX: 100,
  REPO_NAME_MAX: 120,
  REPO_DESC_MAX: 1000,
  LANGUAGE_MAX: 60,
  BRANCH_MAX: 120,
  SHA_MAX: 64,
  NOTES_MAX: 2000,
  TOPICS_MAX: 10,
  TITLE_MAX: 180,
  SUMMARY_MAX: 4000,
  PERSONAL_NOTES_MAX: 5000,
  ONBOARDING_MAX: 8000,
  FILE_PATH_MAX: 500,
  DETECTED_TYPE_MAX: 60,
  MESSAGE_CONTENT_MAX: 4000,
  MESSAGE_PREVIEW_MAX: 240,
  SOURCE_REFS_MAX: 10,
  ACTION_MAX: 80,
  ACTIVITY_SUMMARY_MAX: 240,
  MAX_TREE_ITEMS_DISPLAY: 200,
  MAX_FILE_SIZE_BYTES: 1024 * 512, // 512 KiB per SRS file-size guard
  MAX_ANALYSIS_FILES: 100,
  DEFAULT_QUERY_LIMIT: 100,
} as const;

export const SUPPORTED_EXTENSIONS = new Set([
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.py',
  '.json',
  '.yml',
  '.yaml',
  '.md',
  '.toml',
  '.cfg',
  '.ini',
  '.html',
  '.css',
]);

export const EXCLUDED_DIR_SEGMENTS = [
  'node_modules/',
  '.git/',
  'dist/',
  'build/',
  '__pycache__/',
  '.venv/',
  'venv/',
  '.next/',
  'coverage/',
];

export const SENSITIVE_FILE_PATTERNS = [
  /(^|\/)\.env(\.|$)/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /id_rsa/i,
  /credentials\.json$/i,
  /service[-_]?account.*\.json$/i,
  /secrets?\.(ya?ml|json|toml|env)$/i,
];

export const ANALYSIS_SCOPE_OPTIONS = [
  { value: 'full', label: 'Full repository overview (structure, stack, onboarding)' },
  { value: 'structure', label: 'Directory layout & entry points' },
  { value: 'dependencies', label: 'Frameworks & package dependencies' },
  { value: 'onboarding', label: 'Setup & onboarding notes' },
] as const;

export const ANALYSIS_STATUS_META: Record<
  string,
  { label: string; colorClass: string; bgClass: string }
> = {
  queued: {
    label: 'Queued',
    colorClass: 'text-sky-300',
    bgClass: 'bg-sky-500/15',
  },
  pending: {
    label: 'Pending',
    colorClass: 'text-amber-300',
    bgClass: 'bg-amber-500/15',
  },
  processing: {
    label: 'Processing',
    colorClass: 'text-indigo-300',
    bgClass: 'bg-indigo-500/15',
  },
  completed: {
    label: 'Completed',
    colorClass: 'text-emerald-300',
    bgClass: 'bg-emerald-500/15',
  },
  failed: {
    label: 'Failed',
    colorClass: 'text-rose-300',
    bgClass: 'bg-rose-500/15',
  },
};
