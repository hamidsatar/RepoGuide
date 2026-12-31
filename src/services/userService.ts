import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LIMITS } from '../lib/constants';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { sanitizeText } from '../lib/validators';
import { getTimestampMillis } from '../utils/dateFilters';
import { logActivity } from './activityService';
import type { UserProfile, UserRole, UserStatus } from '../types';

const USERS_COLLECTION = 'users';
const ADMINS_COLLECTION = 'admins';

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, USERS_COLLECTION, uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${USERS_COLLECTION}/${uid}`);
  }
}

export async function updateOwnProfile(
  uid: string,
  updates: {
    name: string;
    bio?: string;
    githubUsername?: string;
    photoURL?: string;
  }
): Promise<UserProfile> {
  const userRef = doc(db, USERS_COLLECTION, uid);
  const payload = {
    name: sanitizeText(updates.name, LIMITS.NAME_MAX),
    bio: sanitizeText(updates.bio || '', LIMITS.BIO_MAX),
    githubUsername: sanitizeText(updates.githubUsername || '', LIMITS.GITHUB_USERNAME_MAX),
    photoURL: sanitizeText(updates.photoURL || '', LIMITS.PHOTO_URL_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(userRef, payload);
    void logActivity({
      userId: uid,
      action: 'profile_updated',
      entityType: 'user',
      entityId: uid,
      summary: 'Updated profile details',
    });
    const refreshed = await getDoc(userRef);
    return refreshed.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${USERS_COLLECTION}/${uid}`);
  }
}

export async function listAllUsers(maxItems = 100): Promise<UserProfile[]> {
  try {
    const q = query(
      collection(db, USERS_COLLECTION),
      limit(Math.min(maxItems, LIMITS.DEFAULT_QUERY_LIMIT))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, USERS_COLLECTION);
  }
}

export async function adminUpdateUserAccess(params: {
  adminUid: string;
  targetUid: string;
  role: UserRole;
  status: UserStatus;
}): Promise<void> {
  const batch = writeBatch(db);
  const userRef = doc(db, USERS_COLLECTION, params.targetUid);
  const adminRef = doc(db, ADMINS_COLLECTION, params.targetUid);

  batch.update(userRef, {
    role: params.role,
    status: params.status,
    updatedAt: serverTimestamp(),
  });

  if (params.role === 'admin') {
    batch.set(adminRef, {
      uid: params.targetUid,
      grantedBy: params.adminUid,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(adminRef);
  }

  try {
    await batch.commit();
    void logActivity({
      userId: params.adminUid,
      action: 'admin_updated_user',
      entityType: 'user',
      entityId: params.targetUid,
      summary: `Set role to ${params.role} and status to ${params.status}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${USERS_COLLECTION}/${params.targetUid}`);
  }
}
