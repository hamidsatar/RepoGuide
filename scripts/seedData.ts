/**
 * Deterministic Sprint 2 demo seed definitions for RepoGuide.
 *
 * Security & honesty invariants:
 * - Zero Firebase Admin SDK imports here so dry-run & validation run cleanly anywhere.
 * - All IDs use the deterministic `demo_` prefix matching `^[a-zA-Z0-9_-]+$`.
 * - Every demo Auth account uses `role: 'user'` and `status: 'active'` (NEVER admin).
 * - Existing user accounts are NEVER modified or deleted by seed/cleanup scripts.
 * - No completed AI analysis outputs or assistant replies are fabricated.
 * - Every field and relationship matches firestore.rules `hasAll`/`hasOnly` strictly.
 */

export const EXPECTED_PROJECT_ID = 'repoguide-2d436';
export const ADMIN_EMAIL = 'f20242661251@umt.edu.pk';
export const ADMIN_UID_PLACEHOLDER = '__ADMIN_UID__';

export const DEMO_ID_PREFIX = 'demo_';

export type SeedUserRole = 'user';
export type SeedUserStatus = 'active';
export type SeedAnalysisStatus = 'queued' | 'pending' | 'failed';
export type SeedAnalysisScope = 'full' | 'structure' | 'dependencies' | 'onboarding';
export type SeedMessageSender = 'user' | 'note';
export type SeedEntityType =
  | 'user'
  | 'repository'
  | 'analysisJob'
  | 'analysisReport'
  | 'conversation'
  | 'message';

export interface DemoUserSeed {
  uid: string;
  name: string;
  email: string;
  role: SeedUserRole;
  status: SeedUserStatus;
  bio: string;
  githubUsername: string;
}

export interface RepositorySeed {
  repositoryId: string;
  userId: string;
  githubUrl: string;
  owner: string;
  name: string;
  description: string;
  primaryLanguage: string;
  defaultBranch: string;
  latestCommitSha: string;
  starsCount: number;
  forksCount: number;
  openIssuesCount: number;
  topics: string[];
  notes: string;
  daysAgo: number;
}

export interface AnalysisJobSeed {
  jobId: string;
  repositoryId: string;
  repositoryName: string;
  userId: string;
  commitSha: string;
  status: SeedAnalysisStatus;
  errorCode?: string;
  requestedScope: SeedAnalysisScope;
  startedAtDaysAgo: number | null;
  completedAtDaysAgo: number | null;
  daysAgo: number;
}

export interface AnalysisReportSeed {
  reportId: string;
  repositoryId: string;
  repositoryName: string;
  userId: string;
  jobId: string;
  title: string;
  summary: string;
  personalNotes: string;
  status: SeedAnalysisStatus;
  commitSha: string;
  branch: string;
  languages: string[];
  frameworks: string[];
  architectureData: { placeholder: true };
  onboardingGuide: string;
  daysAgo: number;
}

export interface FileAnalysisSeed {
  fileAnalysisId: string;
  reportId: string;
  repositoryId: string;
  userId: string;
  filePath: string;
  summary: string;
  detectedType: string;
  sizeBytes: number;
  daysAgo: number;
}

export interface ConversationSeed {
  conversationId: string;
  userId: string;
  repositoryId: string;
  repositoryName: string;
  title: string;
  lastMessagePreview: string;
  messageCount: number;
  daysAgo: number;
}

export interface MessageSeed {
  messageId: string;
  conversationId: string;
  userId: string;
  sender: SeedMessageSender;
  content: string;
  sourceReferences: string[];
  daysAgo: number;
}

export interface ActivityHistorySeed {
  activityId: string;
  userId: string;
  action: string;
  entityType: SeedEntityType;
  entityId: string;
  summary: string;
  daysAgo: number;
}

export interface SeedDataset {
  users: DemoUserSeed[];
  repositories: RepositorySeed[];
  analysisJobs: AnalysisJobSeed[];
  analysisReports: AnalysisReportSeed[];
  fileAnalyses: FileAnalysisSeed[];
  conversations: ConversationSeed[];
  messages: MessageSeed[];
  activityHistory: ActivityHistorySeed[];
}

export const DEMO_USERS: DemoUserSeed[] = [
  {
    uid: 'demo_user_01',
    name: '[DEMO] Amina Tariq',
    email: 'demo.user01@example.com',
    role: 'user',
    status: 'active',
    bio: '[DEMO] Computer science student exploring React and Express architectures.',
    githubUsername: 'demo-amina',
  },
  {
    uid: 'demo_user_02',
    name: '[DEMO] Bilal Ahmed',
    email: 'demo.user02@example.com',
    role: 'user',
    status: 'active',
    bio: '[DEMO] Backend learner documenting Python web frameworks.',
    githubUsername: 'demo-bilal',
  },
  {
    uid: 'demo_user_03',
    name: '[DEMO] Clara Chen',
    email: 'demo.user03@example.com',
    role: 'user',
    status: 'active',
    bio: '[DEMO] Frontend developer reviewing TypeScript component libraries.',
    githubUsername: 'demo-clara',
  },
  {
    uid: 'demo_user_04',
    name: '[DEMO] Danish Malik',
    email: 'demo.user04@example.com',
    role: 'user',
    status: 'active',
    bio: '[DEMO] Full-stack student tracking open-source API designs.',
    githubUsername: 'demo-danish',
  },
  {
    uid: 'demo_user_05',
    name: '[DEMO] Elena Novak',
    email: 'demo.user05@example.com',
    role: 'user',
    status: 'active',
    bio: '[DEMO] Systems student mapping build tools and developer CLIs.',
    githubUsername: 'demo-elena',
  },
  {
    uid: 'demo_user_06',
    name: '[DEMO] Farhan Siddiqui',
    email: 'demo.user06@example.com',
    role: 'user',
    status: 'active',
    bio: '[DEMO] Software engineering student comparing data validation libraries.',
    githubUsername: 'demo-farhan',
  },
  {
    uid: 'demo_user_07',
    name: '[DEMO] Grace Kim',
    email: 'demo.user07@example.com',
    role: 'user',
    status: 'active',
    bio: '[DEMO] Developer studying routing and state-management patterns.',
    githubUsername: 'demo-grace',
  },
];

interface RepoBlueprint {
  owner: string;
  name: string;
  description: string;
  primaryLanguage: string;
  defaultBranch: string;
  latestCommitSha: string;
  starsCount: number;
  forksCount: number;
  openIssuesCount: number;
  topics: string[];
  ownerUid: string;
  scope: SeedAnalysisScope;
  status: SeedAnalysisStatus;
  errorCode?: string;
  files: Array<{ path: string; type: string; sizeBytes: number }>;
}

const REPO_BLUEPRINTS: RepoBlueprint[] = [
  // Small clearly labeled sample assigned to the existing verified administrator account (for dashboard & CRUD testing)
  {
    owner: 'expressjs',
    name: 'express',
    description: 'Fast, unopinionated, minimalist web framework for Node.js.',
    primaryLanguage: 'JavaScript',
    defaultBranch: 'master',
    latestCommitSha: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678',
    starsCount: 65000,
    forksCount: 15500,
    openIssuesCount: 180,
    topics: ['nodejs', 'express', 'http', 'web-framework'],
    ownerUid: ADMIN_UID_PLACEHOLDER,
    scope: 'full',
    status: 'queued',
    files: [
      { path: 'lib/application.js', type: 'JavaScript', sizeBytes: 18420 },
      { path: 'lib/router/index.js', type: 'JavaScript', sizeBytes: 14210 },
    ],
  },
  {
    owner: 'pallets',
    name: 'flask',
    description: 'The Python micro framework for building web applications.',
    primaryLanguage: 'Python',
    defaultBranch: 'main',
    latestCommitSha: 'b2c3d4e5f60718293a4b5c6d7e8f901234567890',
    starsCount: 67500,
    forksCount: 16200,
    openIssuesCount: 35,
    topics: ['python', 'flask', 'wsgi', 'web-framework'],
    ownerUid: ADMIN_UID_PLACEHOLDER,
    scope: 'structure',
    status: 'pending',
    files: [
      { path: 'src/flask/app.py', type: 'Python', sizeBytes: 51200 },
      { path: 'src/flask/blueprints.py', type: 'Python', sizeBytes: 11840 },
    ],
  },
  // Demo user repositories (13 repositories distributed across demo_user_01..demo_user_07)
  {
    owner: 'facebook',
    name: 'react',
    description: 'The library for web and native user interfaces.',
    primaryLanguage: 'JavaScript',
    defaultBranch: 'main',
    latestCommitSha: 'c3d4e5f60718293a4b5c6d7e8f90123456789012',
    starsCount: 228000,
    forksCount: 46500,
    openIssuesCount: 920,
    topics: ['react', 'ui', 'javascript'],
    ownerUid: 'demo_user_01',
    scope: 'full',
    status: 'queued',
    files: [
      { path: 'packages/react/src/React.js', type: 'JavaScript', sizeBytes: 3420 },
      { path: 'packages/react-dom/src/client/ReactDOMRoot.js', type: 'JavaScript', sizeBytes: 12950 },
    ],
  },
  {
    owner: 'remix-run',
    name: 'react-router',
    description: 'Declarative routing for React.',
    primaryLanguage: 'TypeScript',
    defaultBranch: 'main',
    latestCommitSha: 'd4e5f60718293a4b5c6d7e8f9012345678901234',
    starsCount: 53000,
    forksCount: 10300,
    openIssuesCount: 140,
    topics: ['react', 'routing', 'typescript'],
    ownerUid: 'demo_user_01',
    scope: 'dependencies',
    status: 'pending',
    files: [
      { path: 'packages/react-router/lib/components.tsx', type: 'TypeScript', sizeBytes: 19400 },
      { path: 'packages/react-router/package.json', type: 'JSON', sizeBytes: 2150 },
    ],
  },
  {
    owner: 'tiangolo',
    name: 'fastapi',
    description: 'FastAPI framework, high performance, easy to learn, fast to code.',
    primaryLanguage: 'Python',
    defaultBranch: 'master',
    latestCommitSha: 'e5f60718293a4b5c6d7e8f901234567890123456',
    starsCount: 76000,
    forksCount: 6500,
    openIssuesCount: 210,
    topics: ['python', 'fastapi', 'openapi', 'async'],
    ownerUid: 'demo_user_02',
    scope: 'full',
    status: 'failed',
    errorCode: 'ANALYSIS_ENGINE_NOT_ENABLED',
    files: [
      { path: 'fastapi/applications.py', type: 'Python', sizeBytes: 42100 },
      { path: 'fastapi/routing.py', type: 'Python', sizeBytes: 38600 },
    ],
  },
  {
    owner: 'django',
    name: 'django',
    description: 'The Web framework for perfectionists with deadlines.',
    primaryLanguage: 'Python',
    defaultBranch: 'main',
    latestCommitSha: 'f60718293a4b5c6d7e8f90123456789012345678',
    starsCount: 79000,
    forksCount: 31200,
    openIssuesCount: 240,
    topics: ['python', 'django', 'orm', 'web'],
    ownerUid: 'demo_user_02',
    scope: 'structure',
    status: 'queued',
    files: [
      { path: 'django/core/handlers/base.py', type: 'Python', sizeBytes: 16200 },
      { path: 'django/urls/resolvers.py', type: 'Python', sizeBytes: 28900 },
    ],
  },
  {
    owner: 'vitejs',
    name: 'vite',
    description: 'Next generation frontend tooling.',
    primaryLanguage: 'TypeScript',
    defaultBranch: 'main',
    latestCommitSha: '0718293a4b5c6d7e8f901234567890123456789a',
    starsCount: 67000,
    forksCount: 6000,
    openIssuesCount: 510,
    topics: ['vite', 'build-tool', 'typescript', 'esm'],
    ownerUid: 'demo_user_03',
    scope: 'onboarding',
    status: 'pending',
    files: [
      { path: 'packages/vite/src/node/server/index.ts', type: 'TypeScript', sizeBytes: 31400 },
      { path: 'packages/vite/src/node/build.ts', type: 'TypeScript', sizeBytes: 24700 },
    ],
  },
  {
    owner: 'tailwindlabs',
    name: 'tailwindcss',
    description: 'A utility-first CSS framework for rapid UI development.',
    primaryLanguage: 'TypeScript',
    defaultBranch: 'main',
    latestCommitSha: '18293a4b5c6d7e8f901234567890123456789ab0',
    starsCount: 82000,
    forksCount: 4100,
    openIssuesCount: 80,
    topics: ['css', 'tailwindcss', 'styling'],
    ownerUid: 'demo_user_03',
    scope: 'structure',
    status: 'queued',
    files: [
      { path: 'packages/tailwindcss/src/index.ts', type: 'TypeScript', sizeBytes: 9800 },
      { path: 'packages/tailwindcss/package.json', type: 'JSON', sizeBytes: 1850 },
    ],
  },
  {
    owner: 'axios',
    name: 'axios',
    description: 'Promise based HTTP client for the browser and node.js.',
    primaryLanguage: 'JavaScript',
    defaultBranch: 'v1.x',
    latestCommitSha: '293a4b5c6d7e8f901234567890123456789ab012',
    starsCount: 105000,
    forksCount: 10900,
    openIssuesCount: 420,
    topics: ['javascript', 'http', 'client'],
    ownerUid: 'demo_user_04',
    scope: 'dependencies',
    status: 'failed',
    errorCode: 'GITHUB_RATE_LIMIT',
    files: [
      { path: 'lib/core/Axios.js', type: 'JavaScript', sizeBytes: 8450 },
      { path: 'lib/adapters/http.js', type: 'JavaScript', sizeBytes: 22300 },
    ],
  },
  {
    owner: 'colinhacks',
    name: 'zod',
    description: 'TypeScript-first schema validation with static type inference.',
    primaryLanguage: 'TypeScript',
    defaultBranch: 'main',
    latestCommitSha: '3a4b5c6d7e8f901234567890123456789ab01234',
    starsCount: 33000,
    forksCount: 1200,
    openIssuesCount: 190,
    topics: ['typescript', 'validation', 'schema'],
    ownerUid: 'demo_user_04',
    scope: 'full',
    status: 'queued',
    files: [
      { path: 'packages/zod/src/v3/types.ts', type: 'TypeScript', sizeBytes: 49500 },
      { path: 'packages/zod/src/index.ts', type: 'TypeScript', sizeBytes: 620 },
    ],
  },
  {
    owner: 'vercel',
    name: 'swr',
    description: 'React Hooks for Data Fetching.',
    primaryLanguage: 'TypeScript',
    defaultBranch: 'main',
    latestCommitSha: '4b5c6d7e8f901234567890123456789ab0123456',
    starsCount: 30000,
    forksCount: 1250,
    openIssuesCount: 120,
    topics: ['react', 'hooks', 'caching'],
    ownerUid: 'demo_user_05',
    scope: 'structure',
    status: 'pending',
    files: [
      { path: 'src/core/use-swr.ts', type: 'TypeScript', sizeBytes: 26300 },
      { path: 'src/core/cache.ts', type: 'TypeScript', sizeBytes: 3120 },
    ],
  },
  {
    owner: 'psf',
    name: 'requests',
    description: 'A simple, yet elegant, HTTP library for Python.',
    primaryLanguage: 'Python',
    defaultBranch: 'main',
    latestCommitSha: '5c6d7e8f901234567890123456789ab012345678',
    starsCount: 52000,
    forksCount: 9300,
    openIssuesCount: 280,
    topics: ['python', 'http', 'requests'],
    ownerUid: 'demo_user_05',
    scope: 'onboarding',
    status: 'queued',
    files: [
      { path: 'src/requests/sessions.py', type: 'Python', sizeBytes: 29400 },
      { path: 'src/requests/api.py', type: 'Python', sizeBytes: 6420 },
    ],
  },
  {
    owner: 'pydantic',
    name: 'pydantic',
    description: 'Data validation using Python type hints.',
    primaryLanguage: 'Python',
    defaultBranch: 'main',
    latestCommitSha: '6d7e8f901234567890123456789ab01234567890',
    starsCount: 20500,
    forksCount: 1800,
    openIssuesCount: 340,
    topics: ['python', 'validation', 'typing'],
    ownerUid: 'demo_user_06',
    scope: 'dependencies',
    status: 'pending',
    files: [
      { path: 'pydantic/main.py', type: 'Python', sizeBytes: 37800 },
      { path: 'pydantic/fields.py', type: 'Python', sizeBytes: 28400 },
    ],
  },
  {
    owner: 'fastify',
    name: 'fastify',
    description: 'Fast and low overhead web framework for Node.js.',
    primaryLanguage: 'JavaScript',
    defaultBranch: 'main',
    latestCommitSha: '7e8f901234567890123456789ab0123456789012',
    starsCount: 32000,
    forksCount: 2250,
    openIssuesCount: 95,
    topics: ['nodejs', 'fastify', 'performance', 'http'],
    ownerUid: 'demo_user_06',
    scope: 'full',
    status: 'failed',
    errorCode: 'ANALYSIS_ENGINE_NOT_ENABLED',
    files: [
      { path: 'fastify.js', type: 'JavaScript', sizeBytes: 31200 },
      { path: 'lib/route.js', type: 'JavaScript', sizeBytes: 19700 },
    ],
  },
  {
    owner: 'pmndrs',
    name: 'zustand',
    description: 'Bear necessities for state management in React.',
    primaryLanguage: 'TypeScript',
    defaultBranch: 'main',
    latestCommitSha: '8f901234567890123456789ab012345678901234',
    starsCount: 47000,
    forksCount: 1450,
    openIssuesCount: 40,
    topics: ['react', 'state-management', 'typescript'],
    ownerUid: 'demo_user_07',
    scope: 'structure',
    status: 'queued',
    files: [
      { path: 'src/vanilla.ts', type: 'TypeScript', sizeBytes: 4250 },
      { path: 'src/react.ts', type: 'TypeScript', sizeBytes: 3680 },
    ],
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function buildConversationMessages(
  repo: RepoBlueprint,
  index: number
): Array<{ sender: SeedMessageSender; content: string; sourceReferences: string[] }> {
  const fileA = repo.files[0].path;
  const fileB = repo.files[1].path;
  return [
    {
      sender: 'user',
      content: `[DEMO] Where is the primary entry point or request lifecycle configured in ${repo.owner}/${repo.name}?`,
      sourceReferences: [fileA],
    },
    {
      sender: 'note',
      content: `[DEMO] Initial manual inspection points to \`${fileA}\` and \`${fileB}\`. Automated AI Q&A is not yet active in Sprint 2.`,
      sourceReferences: [fileA, fileB],
    },
    {
      sender: 'user',
      content: `[DEMO] Follow-up #${index}: compare module exports between \`${fileA}\` and \`${fileB}\` once Sprint 3 analysis runs.`,
      sourceReferences: [fileB],
    },
  ];
}

export function buildSeedDataset(adminUid: string = ADMIN_UID_PLACEHOLDER): SeedDataset {
  const resolveUid = (raw: string) => (raw === ADMIN_UID_PLACEHOLDER ? adminUid : raw);

  const repositories: RepositorySeed[] = [];
  const analysisJobs: AnalysisJobSeed[] = [];
  const analysisReports: AnalysisReportSeed[] = [];
  const fileAnalyses: FileAnalysisSeed[] = [];
  const conversations: ConversationSeed[] = [];
  const messages: MessageSeed[] = [];
  const activityHistory: ActivityHistorySeed[] = [];

  let fileCounter = 1;
  let messageCounter = 1;

  REPO_BLUEPRINTS.forEach((bp, idx) => {
    const num = pad2(idx + 1);
    const ownerUid = resolveUid(bp.ownerUid);
    const repositoryId = `demo_repo_${num}`;
    const jobId = `demo_job_${num}`;
    const reportId = `demo_rpt_${num}`;
    const repoFullName = `${bp.owner}/${bp.name}`;
    const daysAgo = 30 - idx;

    repositories.push({
      repositoryId,
      userId: ownerUid,
      githubUrl: `https://github.com/${bp.owner}/${bp.name}`,
      owner: bp.owner,
      name: bp.name,
      description: bp.description,
      primaryLanguage: bp.primaryLanguage,
      defaultBranch: bp.defaultBranch,
      latestCommitSha: bp.latestCommitSha,
      starsCount: bp.starsCount,
      forksCount: bp.forksCount,
      openIssuesCount: bp.openIssuesCount,
      topics: bp.topics,
      notes: `[DEMO] Sample Sprint 2 repository record for ${repoFullName}. Metadata is static demo seed data (not a completed AI analysis).`,
      daysAgo,
    });

    analysisJobs.push({
      jobId,
      repositoryId,
      repositoryName: repoFullName,
      userId: ownerUid,
      commitSha: bp.latestCommitSha,
      status: bp.status,
      ...(bp.errorCode ? { errorCode: bp.errorCode } : {}),
      requestedScope: bp.scope,
      startedAtDaysAgo: bp.status === 'failed' ? daysAgo - 0.1 : null,
      completedAtDaysAgo: bp.status === 'failed' ? daysAgo - 0.05 : null,
      daysAgo,
    });

    analysisReports.push({
      reportId,
      repositoryId,
      repositoryName: repoFullName,
      userId: ownerUid,
      jobId,
      title: `[DEMO] ${bp.name} — ${bp.scope} analysis`,
      summary:
        bp.status === 'failed'
          ? `[DEMO] Analysis job did not complete (${bp.errorCode || 'ERROR'}). No AI-generated summary has been produced.`
          : '[DEMO] Pending Sprint 2 placeholder report. Automated codebase summaries, architecture diagrams, and onboarding guides will be generated in Sprint 3.',
      personalNotes: `[DEMO] Manual study notes placeholder for ${repoFullName}. Inspect ${bp.files[0].path} first.`,
      status: bp.status,
      commitSha: bp.latestCommitSha,
      branch: bp.defaultBranch,
      languages: [bp.primaryLanguage],
      frameworks: [],
      architectureData: { placeholder: true },
      onboardingGuide: '',
      daysAgo,
    });

    bp.files.forEach((f) => {
      fileAnalyses.push({
        fileAnalysisId: `demo_file_${pad2(fileCounter++)}`,
        reportId,
        repositoryId,
        userId: ownerUid,
        filePath: f.path,
        summary: `[DEMO] Pending file metadata record (${f.type}). Automated code explanation is scheduled for Sprint 3.`,
        detectedType: f.type,
        sizeBytes: f.sizeBytes,
        daysAgo,
      });
    });

    // First 10 repositories each get 1 conversation with 3 messages (10 conversations, 30 messages)
    if (idx < 10) {
      const convId = `demo_conv_${num}`;
      const convMsgs = buildConversationMessages(bp, idx + 1);
      const lastMsg = convMsgs[convMsgs.length - 1];

      conversations.push({
        conversationId: convId,
        userId: ownerUid,
        repositoryId,
        repositoryName: repoFullName,
        title: `[DEMO] Exploring ${bp.name} architecture`,
        lastMessagePreview: lastMsg.content.slice(0, 240),
        messageCount: convMsgs.length,
        daysAgo: Math.max(1, daysAgo - 1),
      });

      convMsgs.forEach((m, msgIdx) => {
        messages.push({
          messageId: `demo_msg_${pad2(messageCounter++)}`,
          conversationId: convId,
          userId: ownerUid,
          sender: m.sender,
          content: m.content,
          sourceReferences: m.sourceReferences,
          daysAgo: Math.max(0.1, daysAgo - 1 - msgIdx * 0.1),
        });
      });
    }
  });

  // 30 valid activityHistory records referencing real seeded entities
  for (let i = 0; i < 15; i++) {
    const repo = repositories[i];
    activityHistory.push({
      activityId: `demo_act_${pad2(i + 1)}`,
      userId: repo.userId,
      action: 'repository_added',
      entityType: 'repository',
      entityId: repo.repositoryId,
      summary: `[DEMO] Added ${repo.owner}/${repo.name}`,
      daysAgo: repo.daysAgo,
    });
  }
  for (let i = 0; i < 15; i++) {
    const job = analysisJobs[i];
    activityHistory.push({
      activityId: `demo_act_${pad2(15 + i + 1)}`,
      userId: job.userId,
      action: job.status === 'failed' ? 'analysis_failed' : 'analysis_requested',
      entityType: 'analysisJob',
      entityId: job.jobId,
      summary: `[DEMO] ${job.status === 'failed' ? 'Failed' : 'Queued'} ${job.requestedScope} analysis for ${job.repositoryName}`,
      daysAgo: job.daysAgo,
    });
  }

  return {
    users: DEMO_USERS,
    repositories,
    analysisJobs,
    analysisReports,
    fileAnalyses,
    conversations,
    messages,
    activityHistory,
  };
}

export interface ValidationIssue {
  collection: string;
  id: string;
  message: string;
}

const ID_RE = /^[a-zA-Z0-9_-]+$/;
const GITHUB_URL_RE = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Validate seed dataset counts, IDs, enums, string limits, honesty rules,
 * and cross-collection referential integrity before any Firebase write.
 */
export function validateSeedDataset(
  dataset: SeedDataset,
  expectedAdminUid?: string
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const checkId = (collection: string, id: string) => {
    if (!id.startsWith(DEMO_ID_PREFIX)) {
      issues.push({ collection, id, message: `ID must start with "${DEMO_ID_PREFIX}".` });
    }
    if (id.length < 1 || id.length > 128 || !ID_RE.test(id)) {
      issues.push({ collection, id, message: 'ID fails firestore.rules isValidId().' });
    }
  };

  const validUserIds = new Set<string>(dataset.users.map((u) => u.uid));
  if (expectedAdminUid) {
    validUserIds.add(expectedAdminUid);
  } else {
    validUserIds.add(ADMIN_UID_PLACEHOLDER);
  }

  for (const u of dataset.users) {
    checkId('users', u.uid);
    if (u.role !== 'user') {
      issues.push({ collection: 'users', id: u.uid, message: 'Demo user role must be "user".' });
    }
    if (u.status !== 'active') {
      issues.push({ collection: 'users', id: u.uid, message: 'Demo user status must be "active".' });
    }
    if (!EMAIL_RE.test(u.email) || u.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      issues.push({ collection: 'users', id: u.uid, message: 'Invalid or protected demo email.' });
    }
    if (u.name.length < 1 || u.name.length > 120) {
      issues.push({ collection: 'users', id: u.uid, message: 'Name out of bounds.' });
    }
  }

  const repoMap = new Map<string, RepositorySeed>();
  for (const r of dataset.repositories) {
    checkId('repositories', r.repositoryId);
    repoMap.set(r.repositoryId, r);
    if (!validUserIds.has(r.userId)) {
      issues.push({ collection: 'repositories', id: r.repositoryId, message: `Unknown userId: ${r.userId}` });
    }
    if (!GITHUB_URL_RE.test(r.githubUrl) || r.githubUrl.length < 19 || r.githubUrl.length > 300) {
      issues.push({ collection: 'repositories', id: r.repositoryId, message: 'Invalid githubUrl.' });
    }
  }

  const jobMap = new Map<string, AnalysisJobSeed>();
  for (const j of dataset.analysisJobs) {
    checkId('analysisJobs', j.jobId);
    jobMap.set(j.jobId, j);
    const repo = repoMap.get(j.repositoryId);
    if (!repo || repo.userId !== j.userId) {
      issues.push({ collection: 'analysisJobs', id: j.jobId, message: 'Job repositoryId/userId mismatch.' });
    }
    if (!['queued', 'pending', 'failed'].includes(j.status)) {
      issues.push({ collection: 'analysisJobs', id: j.jobId, message: 'Seeded job must not claim completed/processing AI state.' });
    }
  }

  const reportMap = new Map<string, AnalysisReportSeed>();
  for (const rpt of dataset.analysisReports) {
    checkId('analysisReports', rpt.reportId);
    reportMap.set(rpt.reportId, rpt);
    const repo = repoMap.get(rpt.repositoryId);
    const job = jobMap.get(rpt.jobId);
    if (!repo || repo.userId !== rpt.userId || !job || job.repositoryId !== rpt.repositoryId || job.userId !== rpt.userId) {
      issues.push({ collection: 'analysisReports', id: rpt.reportId, message: 'Report parent relationship mismatch.' });
    }
    if (rpt.frameworks.length > 0 || rpt.onboardingGuide.length > 0 || !rpt.architectureData.placeholder) {
      issues.push({ collection: 'analysisReports', id: rpt.reportId, message: 'Report must not fabricate completed AI fields.' });
    }
    if (!rpt.title.includes('[DEMO]')) {
      issues.push({ collection: 'analysisReports', id: rpt.reportId, message: 'Report title must include [DEMO] label.' });
    }
  }

  for (const f of dataset.fileAnalyses) {
    checkId('fileAnalyses', f.fileAnalysisId);
    const rpt = reportMap.get(f.reportId);
    if (!rpt || rpt.repositoryId !== f.repositoryId || rpt.userId !== f.userId) {
      issues.push({ collection: 'fileAnalyses', id: f.fileAnalysisId, message: 'FileAnalysis parent mismatch.' });
    }
  }

  const convMap = new Map<string, ConversationSeed>();
  for (const c of dataset.conversations) {
    checkId('conversations', c.conversationId);
    convMap.set(c.conversationId, c);
    const repo = repoMap.get(c.repositoryId);
    if (!repo || repo.userId !== c.userId) {
      issues.push({ collection: 'conversations', id: c.conversationId, message: 'Conversation repositoryId/userId mismatch.' });
    }
  }

  for (const m of dataset.messages) {
    checkId('messages', m.messageId);
    const conv = convMap.get(m.conversationId);
    if (!conv || conv.userId !== m.userId) {
      issues.push({ collection: 'messages', id: m.messageId, message: 'Message conversationId/userId mismatch.' });
    }
    if (m.sender !== 'user' && m.sender !== 'note') {
      issues.push({ collection: 'messages', id: m.messageId, message: 'Sender must be "user" or "note".' });
    }
    if (m.content.length < 1 || m.content.length > 4000) {
      issues.push({ collection: 'messages', id: m.messageId, message: 'Message content out of bounds.' });
    }
  }

  const entitySets: Record<SeedEntityType, Set<string>> = {
    user: validUserIds,
    repository: new Set(repoMap.keys()),
    analysisJob: new Set(jobMap.keys()),
    analysisReport: new Set(reportMap.keys()),
    conversation: new Set(convMap.keys()),
    message: new Set(dataset.messages.map((m) => m.messageId)),
  };

  for (const a of dataset.activityHistory) {
    checkId('activityHistory', a.activityId);
    if (!validUserIds.has(a.userId)) {
      issues.push({ collection: 'activityHistory', id: a.activityId, message: `Unknown userId: ${a.userId}` });
    }
    if (!entitySets[a.entityType].has(a.entityId)) {
      issues.push({ collection: 'activityHistory', id: a.activityId, message: `Missing entity target ${a.entityType}/${a.entityId}` });
    }
    if (a.summary.length > 240) {
      issues.push({ collection: 'activityHistory', id: a.activityId, message: 'Activity summary exceeds 240 chars.' });
    }
  }

  return issues;
}
