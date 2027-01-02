/**
 * Clean service interface definitions prepared for Sprint 3 Gemini integration.
 *
 * IMPORTANT:
 * - AI execution is intentionally NOT active in this build.
 * - Do NOT call LLM providers from client code or expose API keys in the browser.
 * - Future implementation must execute server-side (Express route using @google/genai),
 *   treat repository source code as untrusted input (SEC-10, SEC-16), redact secrets (SEC-11),
 *   and attach commit SHA provenance & file path citations (SEC-17, SEC-18).
 */

import type { AnalysisScope, ArchitectureData } from '../types';

export interface CodebaseAnalysisRequest {
  repositoryId: string;
  githubUrl: string;
  branch: string;
  commitSha?: string;
  scope: AnalysisScope;
  maxFiles?: number;
  maxFileBytes?: number;
}

export interface CodebaseAnalysisResult {
  languages: string[];
  frameworks: string[];
  entryPoints: string[];
  apiRoutes: string[];
  databaseModels: string[];
  architectureData: ArchitectureData;
  onboardingGuide: string;
  sourceCommitSha: string;
}

export interface GroundedChatRequest {
  repositoryId: string;
  conversationId: string;
  question: string;
  commitSha?: string;
}

export interface GroundedChatResponse {
  answer: string;
  sourceReferences: Array<{ filePath: string; lineRange?: string }>;
  isInferred: boolean;
}

export interface RepoGuideAIService {
  readonly isAvailable: boolean;
  readonly phase: 'sprint-3-planned';
  analyzeRepository(request: CodebaseAnalysisRequest): Promise<CodebaseAnalysisResult>;
  askRepositoryQuestion(request: GroundedChatRequest): Promise<GroundedChatResponse>;
}

export const futureAIService: RepoGuideAIService = {
  isAvailable: false,
  phase: 'sprint-3-planned',
  async analyzeRepository(): Promise<CodebaseAnalysisResult> {
    throw new Error('Automated AI codebase analysis is planned for Sprint 3 and is not yet enabled.');
  },
  async askRepositoryQuestion(): Promise<GroundedChatResponse> {
    throw new Error('Repository-aware AI Q&A is planned for Sprint 3 and is not yet enabled.');
  },
};
