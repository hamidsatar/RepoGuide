import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/constants';
import { checkAdminMarker, ensureUserProfile, logoutUser } from '../services/authService';
import { getUserProfile } from '../services/userService';
import type { UserProfile } from '../types';

export interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  authReady: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  const hydrateUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
      setLoading(false);
      setAuthReady(true);
      return;
    }

    setUser(firebaseUser);
    try {
      const userProfile = await ensureUserProfile(firebaseUser);
      setProfile(userProfile);

      const isBootstrappedAdmin =
        firebaseUser.emailVerified &&
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      const hasAdminMarker = isBootstrappedAdmin ? true : await checkAdminMarker(firebaseUser.uid);

      setIsAdmin(isBootstrappedAdmin || hasAdminMarker || userProfile.role === 'admin');
    } catch (error) {
      console.error('Failed to load user profile:', error);
      setIsAdmin(false);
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
    }
  }, []);

  const signOut = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, isAdmin, loading, authReady, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
