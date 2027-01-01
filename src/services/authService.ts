import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';

import { sanitizeText } from '../lib/validators';
import { logActivity } from './activityService';
import type { UserProfile } from '../types';

const USERS_COLLECTION = 'users';
const ADMINS_COLLECTION = 'admins';

// Deduplicate concurrent ensureUserProfile calls (e.g. onAuthStateChanged firing during signup)
const inFlightProfiles = new Map<string, Promise<UserProfile>>();
// Track display name entered on the registration form before updateProfile completes
const pendingDisplayNames = new Map<string, string>();
// Deduplicate and prevent infinite loops for bootstrapped admin synchronization
const inFlightAdminSync = new Map<string, Promise<AdminSyncResult>>();
const attemptedAdminSyncUids = new Set<string>();

export interface AdminSyncResult {
  synced: boolean;
  profile: UserProfile;
  hasAdminMarker: boolean;
  error?: string;
}

export function clearAdminSyncState(uid?: string): void {
  if (uid) {
    attemptedAdminSyncUids.delete(uid);
  } else {
    attemptedAdminSyncUids.clear();
  }
}

export function rememberRegistrationName(email: string, name: string): void {
  const key = email.trim().toLowerCase();
  if (key && name.trim()) {
    pendingDisplayNames.set(key, sanitizeText(name, LIMITS.NAME_MAX));
  }
}

// Deduplicate concurrent ensureUserProfile calls (e.g. onAuthStateChanged firing during signup)
const inFlightProfiles = new Map<string, Promise<UserProfile>>();
// Track display name entered on the registration form before updateProfile finishes
const pendingDisplayNames = new Map<string, string>();

export function rememberRegistrationName(email: string, name: string): void {
  const key = email.trim().toLowerCase();
  if (key && name.trim()) {
    pendingDisplayNames.set(key, sanitizeText(name, LIMITS.NAME_MAX));
  }
}

export async function ensureUserProfile(user: User, fallbackName?: string): Promise<UserProfile> {
  const existingPromise = inFlightProfiles.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const emailKey = (user.email || '').trim().toLowerCase();
  const preferredName = fallbackName || pendingDisplayNames.get(emailKey);

  const task = (async (): Promise<UserProfile> => {
    const userRef = doc(db, USERS_COLLECTION, user.uid);
    try {
      const existingSnap = await getDoc(userRef);
      if (existingSnap.exists()) {
        if (emailKey) pendingDisplayNames.delete(emailKey);
        return existingSnap.data() as UserProfile;
      }

      const derivedName = sanitizeText(
        preferredName || user.displayName || user.email?.split('@')[0] || 'Developer',
        LIMITS.NAME_MAX
      );
      const email = emailKey.slice(0, LIMITS.EMAIL_MAX);

      // Never store passwords or password hashes in Firestore (SEC-01)
      const profileData = {
        uid: user.uid,
        name: derivedName || 'Developer',
        email,
        // New registrations strictly receive role 'user' and status 'active' (SEC-05)
        role: 'user' as const,
        status: 'active' as const,
        ...(user.photoURL ? { photoURL: sanitizeText(user.photoURL, LIMITS.PHOTO_URL_MAX) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(userRef, profileData);
      if (emailKey) pendingDisplayNames.delete(emailKey);

      void logActivity({
        userId: user.uid,
        action: 'account_created',
        entityType: 'user',
        entityId: user.uid,
        summary: `Created account profile for ${derivedName}`,
      });

      const createdSnap = await getDoc(userRef);
      return createdSnap.data() as UserProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${USERS_COLLECTION}/${user.uid}`);
    } finally {
      inFlightProfiles.delete(user.uid);
    }
  })();

  inFlightProfiles.set(user.uid, task);
  return task;
}

export async function registerWithEmail(name: string, email: string, password: string): Promise<UserProfile> {
  const cleanEmail = email.trim();
  const cleanName = sanitizeText(name, LIMITS.NAME_MAX);
  rememberRegistrationName(cleanEmail, cleanName);

    // Attempt sending email verification (non-blocking if SMTP not yet customized)
    sendEmailVerification(credential.user).catch(() => {});

    return await ensureUserProfile(credential.user, cleanName);
  } catch (error) {
    pendingDisplayNames.delete(cleanEmail.toLowerCase());
    throw error;
  }
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  await authPersistenceReady;
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await ensureUserProfile(credential.user);
  void logActivity({
    userId: credential.user.uid,
    action: 'signed_in',
    entityType: 'user',
    entityId: credential.user.uid,
    summary: 'Signed in with email and password',
  });
  return profile;
}

// Reserved for future Google Sign-In enablement (not exposed in UI yet)
export async function loginWithGoogle(): Promise<UserProfile> {
  await authPersistenceReady;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  const profile = await ensureUserProfile(credential.user);
  void logActivity({
    userId: credential.user.uid,
    action: 'signed_in',
    entityType: 'user',
    entityId: credential.user.uid,
    summary: 'Signed in with Google',
  });
  return profile;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('No authenticated user.');
  await sendEmailVerification(auth.currentUser);
}

export async function checkAdminMarker(uid: string): Promise<boolean> {
  try {
    const markerSnap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
    return markerSnap.exists();
  } catch {
    return false;
  }
}

/**
 * Idempotently synchronize the bootstrapped administrator's Firestore records
 * (users/{uid}.role = 'admin', status = 'active', and /admins/{uid} marker)
 * using a single writeBatch.
 *
 * Security guarantees:
 * - Only runs when email strictly matches BOOTSTRAPPED_ADMIN_EMAIL AND emailVerified is true.
 * - Refreshes the Firebase ID token silently via getIdToken(true) without logging/exposing it.
 * - Server-side enforcement remains strictly inside firestore.rules (isAdmin()).
 * - Deduplicates concurrent calls and stops retrying automatically after a failed attempt.
 */
export async function syncBootstrappedAdminRecord(
  firebaseUser: User,
  currentProfile: UserProfile
): Promise<AdminSyncResult> {
  const emailMatches =
    (firebaseUser.email || '').trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  if (!firebaseUser.emailVerified || !emailMatches) {
    return { synced: false, profile: currentProfile, hasAdminMarker: false };
  }

  const uid = firebaseUser.uid;
  const existingTask = inFlightAdminSync.get(uid);
  if (existingTask) {
    return existingTask;
  }

  if (attemptedAdminSyncUids.has(uid)) {
    const hasMarker = await checkAdminMarker(uid);
    return { synced: false, profile: currentProfile, hasAdminMarker: hasMarker };
  }

  const task = (async (): Promise<AdminSyncResult> => {
    const userRef = doc(db, USERS_COLLECTION, uid);
    const adminRef = doc(db, ADMINS_COLLECTION, uid);

    try {
      // Refresh ID token claims silently so Firestore rules see email_verified: true
      await firebaseUser.getIdToken(true);

      const markerSnap = await getDoc(adminRef);
      const markerExists = markerSnap.exists();
      const needsUserUpdate =
        currentProfile.role !== 'admin' || currentProfile.status !== 'active';
      const needsAdminMarker = !markerExists;

      if (!needsUserUpdate && !needsAdminMarker) {
        attemptedAdminSyncUids.add(uid);
        return { synced: false, profile: currentProfile, hasAdminMarker: true };
      }

      const batch = writeBatch(db);
      if (needsUserUpdate) {
        batch.update(userRef, {
          role: 'admin',
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      }
      if (needsAdminMarker) {
        // Only created when absent because firestore.rules forbids updating /admins/{uid}
        batch.set(adminRef, {
          uid,
          grantedBy: uid,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      attemptedAdminSyncUids.add(uid);

      void logActivity({
        userId: uid,
        action: 'admin_bootstrapped',
        entityType: 'user',
        entityId: uid,
        summary: 'Synchronized verified bootstrap administrator record',
      });

      const refreshedSnap = await getDoc(userRef);
      const updatedProfile = refreshedSnap.exists()
        ? (refreshedSnap.data() as UserProfile)
        : { ...currentProfile, role: 'admin' as const, status: 'active' as const };

      return { synced: true, profile: updatedProfile, hasAdminMarker: true };
    } catch (error) {
      // Mark attempted so permission or rule-deployment errors cannot cause infinite loops
      attemptedAdminSyncUids.add(uid);
      const safeMessage = getSafeErrorMessage(
        error,
        'Unable to synchronize administrator record. Please verify Firestore rules are deployed.'
      );
      console.warn('Bootstrap admin synchronization skipped:', safeMessage);
      return {
        synced: false,
        profile: currentProfile,
        hasAdminMarker: false,
        error: safeMessage,
      };
    } finally {
      inFlightAdminSync.delete(uid);
    }
  })();

  inFlightAdminSync.set(uid, task);
  return task;
}
