/**
 * RepoGuide Sprint 2 — Safe Cleanup Script for Demo Seed Data.
 *
 * Deletes ONLY:
 * - Firestore documents with the exact deterministic `demo_*` IDs defined in scripts/seedData.ts
 * - The 7 designated demo Firebase Auth accounts (`demo_user_01`..`demo_user_07`)
 *
 * NEVER deletes existing real accounts, admin records, or non-demo user documents.
 *
 * Usage:
 *   npm run seed:cleanup:dry-run   # Preview exactly what would be deleted
 *   npm run seed:cleanup           # Execute cleanup
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  ADMIN_EMAIL,
  ADMIN_UID_PLACEHOLDER,
  DEMO_ID_PREFIX,
  DEMO_USERS,
  EXPECTED_PROJECT_ID,
  buildSeedDataset,
} from './seedData.ts';

const isDryRun = process.argv.includes('--dry-run');
const REPO_ROOT = path.resolve(import.meta.dirname, '..');

function assertSafeCredentialsPath(): string {
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (!credPath) {
    throw new Error(
      'Missing GOOGLE_APPLICATION_CREDENTIALS environment variable.\n' +
        'Set it to the absolute path of your service-account JSON stored OUTSIDE the repository.'
    );
  }

  const resolvedCred = path.resolve(credPath);
  const relative = path.relative(REPO_ROOT, resolvedCred);
  if (relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))) {
    throw new Error(
      'Refusing to load service-account credentials located inside the repository folder.'
    );
  }

  if (!fs.existsSync(resolvedCred)) {
    throw new Error(`Service-account file not found at: ${resolvedCred}`);
  }

  return resolvedCred;
}

function assertDemoId(collection: string, id: string): void {
  if (!id.startsWith(DEMO_ID_PREFIX)) {
    throw new Error(`Safety abort: refusing to delete non-demo ID "${collection}/${id}".`);
  }
}

async function main(): Promise<void> {
  const dataset = buildSeedDataset(ADMIN_UID_PLACEHOLDER);

  // Build deletion plan in child -> parent order so references stay clean
  const plan: Array<{ collection: string; ids: string[] }> = [
    { collection: 'activityHistory', ids: dataset.activityHistory.map((a) => a.activityId) },
    { collection: 'messages', ids: dataset.messages.map((m) => m.messageId) },
    { collection: 'conversations', ids: dataset.conversations.map((c) => c.conversationId) },
    { collection: 'fileAnalyses', ids: dataset.fileAnalyses.map((f) => f.fileAnalysisId) },
    { collection: 'analysisReports', ids: dataset.analysisReports.map((r) => r.reportId) },
    { collection: 'analysisJobs', ids: dataset.analysisJobs.map((j) => j.jobId) },
    { collection: 'repositories', ids: dataset.repositories.map((r) => r.repositoryId) },
    { collection: 'users', ids: dataset.users.map((u) => u.uid) },
  ];

  // Validate every target ID starts with demo_
  for (const group of plan) {
    for (const id of group.ids) {
      assertDemoId(group.collection, id);
    }
  }

  if (isDryRun) {
    console.log(`\n=== RepoGuide Sprint 2 Cleanup (DRY-RUN) ===`);
    console.log(`Target project ID : ${EXPECTED_PROJECT_ID}`);
    console.log(`Would delete only deterministic "${DEMO_ID_PREFIX}*" records:`);
    for (const group of plan) {
      console.log(`  ${group.collection.padEnd(16)}: ${group.ids.length} docs`);
    }
    console.log(`  auth demo users : ${DEMO_USERS.length} accounts (${DEMO_USERS.map((u) => u.email).join(', ')})`);
    console.log(`Protected: existing accounts (including ${ADMIN_EMAIL}) and non-demo docs are untouched.`);
    return;
  }

  const credPath = assertSafeCredentialsPath();
  const rawCred = JSON.parse(fs.readFileSync(credPath, 'utf8')) as { project_id?: string };
  if (rawCred.project_id !== EXPECTED_PROJECT_ID) {
    throw new Error(
      `Project ID mismatch: expected "${EXPECTED_PROJECT_ID}" but service-account key is for "${rawCred.project_id || 'unknown'}".`
    );
  }

  const { initializeApp, applicationDefault, getApps } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');
  const { getFirestore } = await import('firebase-admin/firestore');

  if (getApps().length === 0) {
    initializeApp({
      credential: applicationDefault(),
      projectId: EXPECTED_PROJECT_ID,
    });
  }

  const auth = getAuth();
  const db = getFirestore();

  // Resolve protected admin UID (read-only) if present so cleanup can never touch it
  let protectedAdminUid: string | null = null;
  try {
    const adminRecord = await auth.getUserByEmail(ADMIN_EMAIL);
    protectedAdminUid = adminRecord.uid;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code !== 'auth/user-not-found') {
      throw err;
    }
  }

  const demoUserByUid = new Map(DEMO_USERS.map((u) => [u.uid, u]));
  const demoAdminMarkerSnaps = await db.getAll(
    ...DEMO_USERS.map((u) => db.collection('admins').doc(u.uid))
  );
  const protectedMarkerUids = new Set<string>();
  DEMO_USERS.forEach((u, idx) => {
    if (demoAdminMarkerSnaps[idx].exists) {
      protectedMarkerUids.add(u.uid);
    }
  });

  console.log(`\n=== RepoGuide Sprint 2 Cleanup (LIVE) ===`);
  for (const group of plan) {
    const refs = group.ids.map((id) => db.collection(group.collection).doc(id));
    const snaps = await db.getAll(...refs);
    const batch = db.batch();
    let deleted = 0;
    let skipped = 0;
    snaps.forEach((snap, idx) => {
      if (!snap.exists) return;
      const docId = group.ids[idx];

      if (group.collection === 'users') {
        const expected = demoUserByUid.get(docId);
        const data = snap.data() as { email?: string; role?: string } | undefined;
        const emailLower = (data?.email || '').trim().toLowerCase();
        if (
          !expected ||
          docId === protectedAdminUid ||
          protectedMarkerUids.has(docId) ||
          emailLower === ADMIN_EMAIL.trim().toLowerCase() ||
          emailLower !== expected.email.trim().toLowerCase() ||
          data?.role !== 'user'
        ) {
          console.warn(`  Skipping users/${docId}: does not strictly match a non-admin demo user record.`);
          skipped += 1;
          return;
        }
      }

      batch.delete(refs[idx]);
      deleted += 1;
    });
    if (deleted > 0) {
      await batch.commit();
    }
    const suffix = skipped > 0 ? `, ${skipped} skipped for safety` : '';
    console.log(`  ${group.collection.padEnd(16)}: ${deleted} deleted${suffix}`);
  }

  let authDeleted = 0;
  let authMissing = 0;
  let authSkipped = 0;
  for (const demoUser of DEMO_USERS) {
    assertDemoId('auth', demoUser.uid);
    if (demoUser.email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()) {
      throw new Error(`Safety abort: refusing to delete protected admin account ${ADMIN_EMAIL}.`);
    }
    if (demoUser.uid === protectedAdminUid || protectedMarkerUids.has(demoUser.uid)) {
      console.warn(`  Skipping auth/${demoUser.uid}: matches protected administrator account.`);
      authSkipped += 1;
      continue;
    }
    try {
      const existing = await auth.getUser(demoUser.uid);
      if (
        existing.uid !== demoUser.uid ||
        (existing.email || '').trim().toLowerCase() !== demoUser.email.trim().toLowerCase()
      ) {
        console.warn(
          `  Skipping auth/${demoUser.uid}: email "${existing.email || '(none)'}" does not match expected "${demoUser.email}".`
        );
        authSkipped += 1;
        continue;
      }
      await auth.deleteUser(demoUser.uid);
      authDeleted += 1;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/user-not-found') {
        authMissing += 1;
      } else {
        throw err;
      }
    }
  }
  const authSkipSuffix = authSkipped > 0 ? `, ${authSkipped} skipped for safety` : '';
  console.log(`  auth demo users : ${authDeleted} deleted, ${authMissing} not found${authSkipSuffix}`);
}

main().catch((err) => {
  console.error('\nCleanup script error:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
