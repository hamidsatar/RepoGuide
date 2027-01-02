import { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'suspended';

export type AnalysisStatus = 'queued' | 'pending' | 'processing' | 'completed' | 'failed';
export type AnalysisScope = 'full' | 'structure' | 'dependencies' | 'onboarding';

export type MessageSender = 'user' | 'note';

export type EntityType =
  | 'user'
  | 'repository'
  | 'analysisJob'
  | 'analysisReport'
  | 'conversation'
  | 'message';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  photoURL?: string;
  bio?: string;
  githubUsername?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Repository {
  repositoryId: string;
  userId: string;
  githubUrl: string;
  owner: string;
  name: string;
  description?: string;
  primaryLanguage?: string;
  defaultBranch: string;
  latestCommitSha?: string;
  starsCount?: number;
  forksCount?: number;
  openIssuesCount?: number;
  topics?: string[];
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AnalysisJob {
  jobId: string;
  repositoryId: string;
  repositoryName: string;
  userId: string;
  commitSha?: string;
  status: AnalysisStatus;
  errorCode?: string;
  requestedScope: AnalysisScope;
  startedAt?: Timestamp | null;
  completedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ArchitectureData {
  nodes?: Array<{ id: string; label: string; type: string }>;
  edges?: Array<{ from: string; to: string; label?: string }>;
  placeholder?: boolean;
}

export interface AnalysisReport {
  reportId: string;
  repositoryId: string;
  repositoryName: string;
  userId: string;
  jobId: string;
  title: string;
  summary?: string;
  personalNotes?: string;
  status: AnalysisStatus;
  commitSha?: string;
  branch?: string;
  languages?: string[];
  frameworks?: string[];
  architectureData?: ArchitectureData | null;
  onboardingGuide?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FileAnalysis {
  fileAnalysisId: string;
  reportId: string;
  repositoryId: string;
  userId: string;
  filePath: string;
  summary?: string;
  detectedType: string;
  sizeBytes?: number;
  createdAt?: Timestamp | null;
}

export interface Conversation {
  conversationId: string;
  userId: string;
  repositoryId: string;
  repositoryName: string;
  title: string;
  lastMessagePreview?: string;
  messageCount?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Message {
  messageId: string;
  conversationId: string;
  userId: string;
  sender: MessageSender;
  content: string;
  sourceReferences?: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ActivityHistory {
  activityId: string;
  userId: string;
  action: string;
  entityType: EntityType;
  entityId: string;
  summary?: string;
  createdAt?: Timestamp | null;
}

export interface GitHubRepoMetadata {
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
  isPrivate: boolean;
}

export interface GitHubTreeItem {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
  sha: string;
  isSupported: boolean;
  isSensitive: boolean;
  detectedType: string;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
  createdAt: number;
}

export type DateFilterOption = 'all' | '7d' | '30d' | '90d';
