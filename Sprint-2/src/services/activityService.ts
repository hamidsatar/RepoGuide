import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LIMITS } from '../lib/constants';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { generateSafeId, sanitizeText } from '../lib/validators';
import { getTimestampMillis } from '../utils/dateFilters';
import type { ActivityHistory, EntityType } from '../types';

const COLLECTION = 'activityHistory';

export async function logActivity(params: {
  userId: string;
  action: string;
  entityType: EntityType;
  entityId: string;
  summary?: string;
}): Promise<void> {
  const activityId = generateSafeId('act');
  const payload = {
    activityId,
    userId: params.userId,
    action: sanitizeText(params.action, LIMITS.ACTION_MAX),
    entityType: params.entityType,
    entityId: sanitizeText(params.entityId, LIMITS.ID_MAX),
    ...(params.summary ? { summary: sanitizeText(params.summary, LIMITS.ACTIVITY_SUMMARY_MAX) } : {}),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, COLLECTION, activityId), payload);
  } catch (error) {
    // Log cleanly without breaking primary user workflow if audit write fails
    console.warn('Activity log write skipped:', error instanceof Error ? error.message : String(error));
  }
}

export async function listUserActivity(userId: string, maxItems = 20): Promise<ActivityHistory[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      limit(Math.min(maxItems, LIMITS.DEFAULT_QUERY_LIMIT))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ActivityHistory)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function listAllActivity(maxItems = 50): Promise<ActivityHistory[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      limit(Math.min(maxItems, LIMITS.DEFAULT_QUERY_LIMIT))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ActivityHistory)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}
