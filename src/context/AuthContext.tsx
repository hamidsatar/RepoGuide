import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/constants';
import { getSafeErrorMessage } from '../lib/firestoreErrors';
import {
  checkAdminMarker,
  clearAdminSyncState,
  ensureUserProfile,
  logoutUser,
  syncBootstrappedAdminRecord,
} from '../services/authService';
import { getUserProfile } from '../services/userService';
import type { UserProfile } from '../types';

export interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isSuspended: boolean;
  loading: boolean;
  authReady: boolean;
  profileError: string | null;
  refreshProfile: () => Promise<void>;
  retryProfileLoad: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const hydrateUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
      setProfileError(null);
      setLoading(false);
      setAuthReady(true);
      return;
    }

    setLoading(true);
    setProfileError(null);
    setUser(firebaseUser);
    try {
      // Refresh Firebase Auth user metadata so emailVerified reflects link clicks promptly
      try {
        await firebaseUser.reload();
      } catch {
        // Continue with cached auth state if offline/transiently unreachable
      }

      const activeUser = auth.currentUser || firebaseUser;
      let userProfile = await ensureUserProfile(activeUser);

      const isBootstrappedAdmin =
        Boolean(activeUser.emailVerified) &&
        activeUser.email?.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      let hasAdminMarker = false;
      if (isBootstrappedAdmin) {
        // Complete idempotent admin bootstrap before deciding admin navigation
        const syncResult = await syncBootstrappedAdminRecord(activeUser, userProfile);
        userProfile = syncResult.profile;
        hasAdminMarker = syncResult.hasAdminMarker;
      } else {
        hasAdminMarker = await checkAdminMarker(activeUser.uid);
      }

      setProfile(userProfile);
      setIsAdmin(hasAdminMarker || userProfile.role === 'admin');
    } catch (error) {
      console.error('Failed to load user profile:', error);
      setProfile(null);
      setIsAdmin(false);
      setProfileError(
        getSafeErrorMessage(
          error,
          'Unable to load your profile from Firestore. Please check that Cloud Firestore is enabled and security rules are deployed.'
        )
      );
    } finally {
      setLoading(false);
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      void hydrateUser(firebaseUser);
    });
    return unsubscribe;
  }, [hydrateUser]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const latest = await getUserProfile(auth.currentUser.uid);
    if (latest) {
      setProfile(latest);
      setProfileError(null);
    }
  }, []);

  const retryProfileLoad = useCallback(async () => {
    clearAdminSyncState(auth.currentUser?.uid);
    await hydrateUser(auth.currentUser);
  }, [hydrateUser]);

  const signOut = useCallback(async () => {
    const signingOutUid = auth.currentUser?.uid;
    await logoutUser();
    clearAdminSyncState(signingOutUid);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
    setProfileError(null);
  }, []);

  const isSuspended = profile?.status === 'suspended';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        isSuspended,
        loading,
        authReady,
        profileError,
        refreshProfile,
        retryProfileLoad,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
