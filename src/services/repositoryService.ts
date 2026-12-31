import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LIMITS } from '../lib/constants';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { generateSafeId, sanitizeText } from '../lib/validators';
import { getTimestampMillis } from '../utils/dateFilters';
import { logActivity } from './activityService';
import type { GitHubRepoMetadata, Repository } from '../types';

const COLLECTION = 'repositories';

async function batchDeleteRefs(refs: DocumentReference[]): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    refs.slice(i, i + CHUNK_SIZE).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

export async function createRepository(
  userId: string,
  metadata: GitHubRepoMetadata,
  notes?: string
): Promise<Repository> {
  const repositoryId = generateSafeId('repo');
  const payload = {
    repositoryId,
    userId,
    githubUrl: metadata.githubUrl,
    owner: sanitizeText(metadata.owner, LIMITS.OWNER_MAX),
    name: sanitizeText(metadata.name, LIMITS.REPO_NAME_MAX),
    description: sanitizeText(metadata.description, LIMITS.REPO_DESC_MAX),
    primaryLanguage: sanitizeText(metadata.primaryLanguage || 'Unknown', LIMITS.LANGUAGE_MAX),
    defaultBranch: sanitizeText(metadata.defaultBranch || 'main', LIMITS.BRANCH_MAX),
    latestCommitSha: sanitizeText(metadata.latestCommitSha || '', LIMITS.SHA_MAX),
    starsCount: Math.max(0, Math.min(10000000, Math.floor(metadata.starsCount || 0))),
    forksCount: Math.max(0, Math.min(10000000, Math.floor(metadata.forksCount || 0))),
    openIssuesCount: Math.max(0, Math.min(10000000, Math.floor(metadata.openIssuesCount || 0))),
    topics: metadata.topics.slice(0, LIMITS.TOPICS_MAX).map((t) => sanitizeText(t, 60)),
    notes: sanitizeText(notes || '', LIMITS.NOTES_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, COLLECTION, repositoryId), payload);
    void logActivity({
      userId,
      action: 'repository_added',
      entityType: 'repository',
      entityId: repositoryId,
      summary: `Added ${payload.owner}/${payload.name}`,
    });
    const snap = await getDoc(doc(db, COLLECTION, repositoryId));
    return snap.data() as Repository;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${repositoryId}`);
  }
}

export async function listUserRepositories(userId: string): Promise<Repository[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      limit(LIMITS.DEFAULT_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Repository)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function listAllRepositories(): Promise<Repository[]> {
  try {
    const q = query(collection(db, COLLECTION), limit(LIMITS.DEFAULT_QUERY_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Repository)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function getRepositoryById(repositoryId: string): Promise<Repository | null> {
  try {
    const snap = await getDoc(doc(db, COLLECTION, repositoryId));
    return snap.exists() ? (snap.data() as Repository) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${COLLECTION}/${repositoryId}`);
  }
}

export async function updateRepository(
  userId: string,
  repositoryId: string,
  updates: Partial<{
    description: string;
    primaryLanguage: string;
    defaultBranch: string;
    latestCommitSha: string;
    starsCount: number;
    forksCount: number;
    openIssuesCount: number;
    topics: string[];
    notes: string;
  }>
): Promise<Repository> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.description !== undefined) payload.description = sanitizeText(updates.description, LIMITS.REPO_DESC_MAX);
  if (updates.primaryLanguage !== undefined) payload.primaryLanguage = sanitizeText(updates.primaryLanguage, LIMITS.LANGUAGE_MAX);
  if (updates.defaultBranch !== undefined) payload.defaultBranch = sanitizeText(updates.defaultBranch, LIMITS.BRANCH_MAX);
  if (updates.latestCommitSha !== undefined) payload.latestCommitSha = sanitizeText(updates.latestCommitSha, LIMITS.SHA_MAX);
  if (updates.starsCount !== undefined) payload.starsCount = Math.max(0, Math.floor(updates.starsCount));
  if (updates.forksCount !== undefined) payload.forksCount = Math.max(0, Math.floor(updates.forksCount));
  if (updates.openIssuesCount !== undefined) payload.openIssuesCount = Math.max(0, Math.floor(updates.openIssuesCount));
  if (updates.topics !== undefined) {
    payload.topics = updates.topics.slice(0, LIMITS.TOPICS_MAX).map((t) => sanitizeText(t, 60));
  }
  if (updates.notes !== undefined) payload.notes = sanitizeText(updates.notes, LIMITS.NOTES_MAX);

  try {
    const ref = doc(db, COLLECTION, repositoryId);
    await updateDoc(ref, payload);
    void logActivity({
      userId,
      action: 'repository_updated',
      entityType: 'repository',
      entityId: repositoryId,
      summary: 'Updated repository details',
    });
    const snap = await getDoc(ref);
    return snap.data() as Repository;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${repositoryId}`);
  }
}

/**
 * Cascade-delete a repository and all user-owned dependent records (FR-17, §6.2).
 */
export async function deleteRepositoryCascade(userId: string, repository: Repository): Promise<void> {
  try {
    const refsToDelete: DocumentReference[] = [];

    const [filesSnap, reportsSnap, jobsSnap, convsSnap] = await Promise.all([
      getDocs(query(collection(db, 'fileAnalyses'), where('userId', '==', userId), where('repositoryId', '==', repository.repositoryId), limit(200))),
      getDocs(query(collection(db, 'analysisReports'), where('userId', '==', userId), where('repositoryId', '==', repository.repositoryId), limit(200))),
      getDocs(query(collection(db, 'analysisJobs'), where('userId', '==', userId), where('repositoryId', '==', repository.repositoryId), limit(200))),
      getDocs(query(collection(db, 'conversations'), where('userId', '==', userId), where('repositoryId', '==', repository.repositoryId), limit(200))),
    ]);

    for (const convDoc of convsSnap.docs) {
      const msgSnap = await getDocs(
        query(collection(db, 'messages'), where('userId', '==', userId), where('conversationId', '==', convDoc.id), limit(200))
      );
      msgSnap.docs.forEach((m) => refsToDelete.push(m.ref));
      refsToDelete.push(convDoc.ref);
    }

    filesSnap.docs.forEach((d) => refsToDelete.push(d.ref));
    reportsSnap.docs.forEach((d) => refsToDelete.push(d.ref));
    jobsSnap.docs.forEach((d) => refsToDelete.push(d.ref));
    refsToDelete.push(doc(db, COLLECTION, repository.repositoryId));

    await batchDeleteRefs(refsToDelete);

    void logActivity({
      userId,
      action: 'repository_deleted',
      entityType: 'repository',
      entityId: repository.repositoryId,
      summary: `Deleted ${repository.owner}/${repository.name} and linked records`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${repository.repositoryId}`);
  }
}
