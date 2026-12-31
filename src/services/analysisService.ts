import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LIMITS } from '../lib/constants';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { generateSafeId, sanitizeText } from '../lib/validators';
import { getTimestampMillis } from '../utils/dateFilters';
import { logActivity } from './activityService';
import type {
  AnalysisJob,
  AnalysisReport,
  AnalysisScope,
  AnalysisStatus,
  FileAnalysis,
  Repository,
} from '../types';

const JOBS_COLLECTION = 'analysisJobs';
const REPORTS_COLLECTION = 'analysisReports';
const FILES_COLLECTION = 'fileAnalyses';

export async function createAnalysisRequest(params: {
  userId: string;
  repository: Repository;
  scope: AnalysisScope;
  title: string;
  personalNotes?: string;
  initialStatus?: 'queued' | 'pending';
}): Promise<{ job: AnalysisJob; report: AnalysisReport }> {
  const jobId = generateSafeId('job');
  const reportId = generateSafeId('rpt');
  const repoFullName = sanitizeText(`${params.repository.owner}/${params.repository.name}`, 225);
  const status: AnalysisStatus = params.initialStatus || 'queued';

  const jobPayload = {
    jobId,
    repositoryId: params.repository.repositoryId,
    repositoryName: repoFullName,
    userId: params.userId,
    commitSha: sanitizeText(params.repository.latestCommitSha || '', LIMITS.SHA_MAX),
    status,
    requestedScope: params.scope,
    startedAt: null,
    completedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const reportPayload = {
    reportId,
    repositoryId: params.repository.repositoryId,
    repositoryName: repoFullName,
    userId: params.userId,
    jobId,
    title: sanitizeText(params.title, LIMITS.TITLE_MAX),
    // Explicitly honest pending summary — never fabricate AI output before Sprint 3
    summary:
      'Analysis request saved and waiting to run. Deep automated summaries, architecture diagrams, and setup instructions will appear here once processing completes.',
    personalNotes: sanitizeText(params.personalNotes || '', LIMITS.PERSONAL_NOTES_MAX),
    status,
    commitSha: sanitizeText(params.repository.latestCommitSha || '', LIMITS.SHA_MAX),
    branch: sanitizeText(params.repository.defaultBranch || 'main', LIMITS.BRANCH_MAX),
    languages:
      params.repository.primaryLanguage && params.repository.primaryLanguage !== 'Unknown'
        ? [sanitizeText(params.repository.primaryLanguage, 60)]
        : [],
    frameworks: [],
    architectureData: { placeholder: true },
    onboardingGuide: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, JOBS_COLLECTION, jobId), jobPayload);
    batch.set(doc(db, REPORTS_COLLECTION, reportId), reportPayload);
    await batch.commit();

    void logActivity({
      userId: params.userId,
      action: 'analysis_requested',
      entityType: 'analysisJob',
      entityId: jobId,
      summary: `Queued ${params.scope} analysis for ${repoFullName}`,
    });

    const [jobSnap, reportSnap] = await Promise.all([
      getDoc(doc(db, JOBS_COLLECTION, jobId)),
      getDoc(doc(db, REPORTS_COLLECTION, reportId)),
    ]);
    return {
      job: jobSnap.data() as AnalysisJob,
      report: reportSnap.data() as AnalysisReport,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, JOBS_COLLECTION);
  }
}

export async function listUserAnalysisJobs(userId: string): Promise<AnalysisJob[]> {
  try {
    const q = query(
      collection(db, JOBS_COLLECTION),
      where('userId', '==', userId),
      limit(LIMITS.DEFAULT_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AnalysisJob)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, JOBS_COLLECTION);
  }
}

export async function listAllAnalysisJobs(): Promise<AnalysisJob[]> {
  try {
    const q = query(collection(db, JOBS_COLLECTION), limit(LIMITS.DEFAULT_QUERY_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AnalysisJob)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, JOBS_COLLECTION);
  }
}

export async function listUserAnalysisReports(userId: string): Promise<AnalysisReport[]> {
  try {
    const q = query(
      collection(db, REPORTS_COLLECTION),
      where('userId', '==', userId),
      limit(LIMITS.DEFAULT_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AnalysisReport)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, REPORTS_COLLECTION);
  }
}

export async function getAnalysisReportById(reportId: string): Promise<AnalysisReport | null> {
  try {
    const snap = await getDoc(doc(db, REPORTS_COLLECTION, reportId));
    return snap.exists() ? (snap.data() as AnalysisReport) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${REPORTS_COLLECTION}/${reportId}`);
  }
}

export async function updateAnalysisReportMeta(
  userId: string,
  reportId: string,
  updates: { title: string; personalNotes: string }
): Promise<AnalysisReport> {
  const ref = doc(db, REPORTS_COLLECTION, reportId);
  try {
    await updateDoc(ref, {
      title: sanitizeText(updates.title, LIMITS.TITLE_MAX),
      personalNotes: sanitizeText(updates.personalNotes, LIMITS.PERSONAL_NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
    void logActivity({
      userId,
      action: 'report_updated',
      entityType: 'analysisReport',
      entityId: reportId,
      summary: `Updated report "${sanitizeText(updates.title, 80)}"`,
    });
    const snap = await getDoc(ref);
    return snap.data() as AnalysisReport;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${REPORTS_COLLECTION}/${reportId}`);
  }
}

export async function listReportFileAnalyses(userId: string, reportId: string): Promise<FileAnalysis[]> {
  try {
    const q = query(
      collection(db, FILES_COLLECTION),
      where('userId', '==', userId),
      where('reportId', '==', reportId),
      limit(LIMITS.MAX_ANALYSIS_FILES)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FileAnalysis);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, FILES_COLLECTION);
  }
}

export async function deleteAnalysisRecord(userId: string, report: AnalysisReport): Promise<void> {
  try {
    const batch = writeBatch(db);
    const filesSnap = await getDocs(
      query(
        collection(db, FILES_COLLECTION),
        where('userId', '==', userId),
        where('reportId', '==', report.reportId),
        limit(200)
      )
    );
    filesSnap.docs.forEach((f) => batch.delete(f.ref));
    batch.delete(doc(db, REPORTS_COLLECTION, report.reportId));
    if (report.jobId) {
      batch.delete(doc(db, JOBS_COLLECTION, report.jobId));
    }
    await batch.commit();

    void logActivity({
      userId,
      action: 'analysis_deleted',
      entityType: 'analysisReport',
      entityId: report.reportId,
      summary: `Deleted report "${sanitizeText(report.title, 80)}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${REPORTS_COLLECTION}/${report.reportId}`);
  }
}
