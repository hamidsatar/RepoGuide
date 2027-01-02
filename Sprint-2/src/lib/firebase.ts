import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const requiredEnv = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const missingKeys = Object.entries(requiredEnv)
  .filter(([, value]) => !value || value.trim().length === 0)
  .map(([key]) => key);

if (missingKeys.length > 0) {
  throw new Error(
    `Missing Firebase environment variables in .env.local: ${missingKeys.join(', ')}. ` +
      'Copy .env.example to .env.local and fill in your Firebase Web app configuration.'
  );
}

const measurementId = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim();
const rawDatabaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim();
const databaseId = rawDatabaseId && rawDatabaseId !== '(default)' ? rawDatabaseId : undefined;

const firebaseConfig = {
  apiKey: requiredEnv.apiKey!,
  authDomain: requiredEnv.authDomain!,
  projectId: requiredEnv.projectId!,
  storageBucket: requiredEnv.storageBucket!,
  messagingSenderId: requiredEnv.messagingSenderId!,
  appId: requiredEnv.appId!,
  ...(measurementId ? { measurementId } : {}),
};

// Avoid duplicate initialization during hot reload
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);

// Persist authenticated sessions across page refreshes (FR-02 / FR-03)
export const authPersistenceReady = setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback silently if browser blocks local storage inside a restricted context
});

export const firebaseProjectId = firebaseConfig.projectId;
export const firestoreDatabaseId = databaseId ?? '(default)';
