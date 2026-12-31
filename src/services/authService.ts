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
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { LIMITS } from '../lib/constants';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { sanitizeText } from '../lib/validators';
import { logActivity } from './activityService';
import type { UserProfile } from '../types';

const USERS_COLLECTION = 'users';

export async function ensureUserProfile(user: User, fallbackName?: string): Promise<UserProfile> {
  const userRef = doc(db, USERS_COLLECTION, user.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      return existingSnap.data() as UserProfile;
    }

    const derivedName = sanitizeText(
      fallbackName || user.displayName || user.email?.split('@')[0] || 'Developer',
      LIMITS.NAME_MAX
    );
    const email = (user.email || '').trim().toLowerCase().slice(0, LIMITS.EMAIL_MAX);

    const profileData = {
      uid: user.uid,
      name: derivedName || 'Developer',
      email,
      // New registrations strictly receive role 'user' (SEC-05)
      role: 'user' as const,
      status: 'active' as const,
      ...(user.photoURL ? { photoURL: sanitizeText(user.photoURL, LIMITS.PHOTO_URL_MAX) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, profileData);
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
  }
}

export async function registerWithEmail(name: string, email: string, password: string): Promise<UserProfile> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = sanitizeText(name, LIMITS.NAME_MAX);
  await updateProfile(credential.user, { displayName: cleanName });

  // Attempt sending email verification (non-blocking if SMTP not yet customized)
  sendEmailVerification(credential.user).catch(() => {});

  return ensureUserProfile(credential.user, cleanName);
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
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

export async function loginWithGoogle(): Promise<UserProfile> {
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
    const markerSnap = await getDoc(doc(db, 'admins', uid));
    return markerSnap.exists();
  } catch {
    return false;
  }
}
