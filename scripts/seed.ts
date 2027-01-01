/**
 * RepoGuide Sprint 2 — Idempotent Firebase Admin SDK Seeding Script.
 *
 * Usage:
 *   npm run seed:dry-run    # Validates schemas & previews all writes (zero Firebase writes)
 *   npm run seed            # Creates 7 demo Auth users & seeds deterministic demo_* documents
 *
 * Security requirements:
 * - Lives strictly inside scripts/ (never imported in src/).
 * - Requires GOOGLE_APPLICATION_CREDENTIALS pointing to a service-account JSON
 *   stored OUTSIDE this repository folder.
 * - Never prints passwords, private keys, or credential contents.
 * - Never modifies existing real users or grants admin privileges to demo users.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ADMIN_EMAIL,
  ADMIN_UID_PLACEHOLDER,
  DEMO_USERS,
  EXPECTED_PROJECT_ID,
  buildSeedDataset,
  validateSeedDataset,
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
      'Refusing to load service-account credentials located inside the repository folder.\n' +
        'Move the JSON file outside the repo (for example, C:\\secrets\\repoguide-admin-key.json) and update GOOGLE_APPLICATION_CREDENTIALS.'
    );
  }

  if (!fs.existsSync(resolvedCred)) {
    throw new Error(`Service-account file not found at: ${resolvedCred}`);
  }

  return resolvedCred;
}

function daysAgoDate(daysAgo: number): Date {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

function printSummary(
  dataset: ReturnType<typeof buildSeedDataset>,
  mode: 'DRY-RUN' | 'LIVE',
  adminUidLabel: string
) {
  const adminRepoCount = dataset.repositories.filter((r) => r.userId === adminUidLabel).length;
  console.log(`\n=== RepoGuide Sprint 2 Seed (${mode}) ===`);
  console.log(`Target project ID : ${EXPECTED_PROJECT_ID}`);
  console.log(`Admin sample owner: ${ADMIN_EMAIL} (${adminUidLabel}) -> ${adminRepoCount} repos`);
  console.log(`Planned demo records:`);
  console.log(`  users           : ${dataset.users.length} new demo Auth users (+ 3 existing = 10 total)`);
  console.log(`  repositories    : ${dataset.repositories.length}`);
  console.log(`  analysisJobs    : ${dataset.analysisJobs.length}`);
  console.log(`  analysisReports : ${dataset.analysisReports.length}`);
  console.log(`  fileAnalyses    : ${dataset.fileAnalyses.length}`);
  console.log(`  conversations   : ${dataset.conversations.length}`);
  console.log(`  messages        : ${dataset.messages.length}`);
  console.log(`  activityHistory : ${dataset.activityHistory.length}`);
  console.log(`Demo ID range examples:`);
  console.log(`  ${dataset.users[0].uid} .. ${dataset.users[dataset.users.length - 1].uid}`);
  console.log(`  ${dataset.repositories[0].repositoryId} .. ${dataset.repositories[dataset.repositories.length - 1].repositoryId}`);
  console.log(`  ${dataset.fileAnalyses[0].fileAnalysisId} .. ${dataset.fileAnalyses[dataset.fileAnalyses.length - 1].fileAnalysisId}`);
  console.log(`  ${dataset.activityHistory[0].activityId} .. ${dataset.activityHistory[dataset.activityHistory.length - 1].activityId}`);
}

async function runDryRun(): Promise<void> {
  const dataset = buildSeedDataset(ADMIN_UID_PLACEHOLDER);
  const issues = validateSeedDataset(dataset);
  printSummary(dataset, 'DRY-RUN', ADMIN_UID_PLACEHOLDER);

  if (issues.length > 0) {
    console.error('\nValidation FAILED:');
    for (const issue of issues) {
      console.error(`  [${issue.collection}/${issue.id}] ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log('\nValidation PASSED: 0 schema or relationship issues.');
  console.log('Dry-run complete. No Firebase Auth users or Firestore documents were created or modified.');
}

async function runLiveSeed(): Promise<void> {
  const credPath = assertSafeCredentialsPath();
  const rawCred = JSON.parse(fs.readFileSync(credPath, 'utf8')) as { project_id?: string };
  if (rawCred.project_id !== EXPECTED_PROJECT_ID) {
    throw new Error(
      `Project ID mismatch: expected "${EXPECTED_PROJECT_ID}" but service-account key is for "${rawCred.project_id || 'unknown'}".`
    );
  }

  const { initializeApp, applicationDefault, getApps } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');
  const { getFirestore, Timestamp } = await import('firebase-admin/firestore');

  if (getApps().length === 0) {
    initializeApp({
      credential: applicationDefault(),
      projectId: EXPECTED_PROJECT_ID,
    });
  }

  const auth = getAuth();
  const db = getFirestore();

  // Look up the existing verified admin account without modifying it
  const adminUserRecord = await auth.getUserByEmail(ADMIN_EMAIL);
  const dataset = buildSeedDataset(adminUserRecord.uid);
  const issues = validateSeedDataset(dataset, adminUserRecord.uid);
  if (issues.length > 0) {
    throw new Error(`Seed validation failed with ${issues.length} issue(s). Aborting before any write.`);
  }

  printSummary(dataset, 'LIVE', adminUserRecord.uid);

  // 1. Preflight ALL 7 demo UIDs, emails, and Firestore user/admin docs BEFORE creating any Auth users
  const seenUids = new Set<string>();
  const seenEmails = new Set<string>();
  const collisions: string[] = [];
  const authUsersToCreate: typeof DEMO_USERS = [];
  let authExisting = 0;

  for (const demoUser of DEMO_USERS) {
    const normalizedEmail = demoUser.email.trim().toLowerCase();
    const adminEmailLower = ADMIN_EMAIL.trim().toLowerCase();

    if (seenUids.has(demoUser.uid)) {
      collisions.push(`Duplicate demo UID in seed configuration: "${demoUser.uid}".`);
      continue;
    }
    if (seenEmails.has(normalizedEmail)) {
      collisions.push(`Duplicate demo email in seed configuration: "${demoUser.email}".`);
      continue;
    }
    seenUids.add(demoUser.uid);
    seenEmails.add(normalizedEmail);

    if (demoUser.uid === adminUserRecord.uid) {
      collisions.push(
        `Protected admin UID collision: demo UID "${demoUser.uid}" matches admin account "${ADMIN_EMAIL}".`
      );
      continue;
    }
    if (normalizedEmail === adminEmailLower) {
      collisions.push(
        `Protected admin email collision: demo email "${demoUser.email}" matches admin account.`
      );
      continue;
    }

    let uidMatch: { uid: string; email?: string } | null = null;
    try {
      const record = await auth.getUser(demoUser.uid);
      uidMatch = { uid: record.uid, email: record.email };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/user-not-found') {
        throw err;
      }
    }

    let emailMatch: { uid: string; email?: string } | null = null;
    try {
      const record = await auth.getUserByEmail(demoUser.email);
      emailMatch = { uid: record.uid, email: record.email };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/user-not-found') {
        throw err;
      }
    }

    let userHasCollision = false;

    if (uidMatch) {
      const existingEmailLower = (uidMatch.email || '').trim().toLowerCase();
      if (existingEmailLower !== normalizedEmail) {
        collisions.push(
          `Auth UID collision: UID "${demoUser.uid}" already exists with email "${uidMatch.email || '(none)'}", expected "${demoUser.email}".`
        );
        userHasCollision = true;
      }
    }

    if (emailMatch && emailMatch.uid !== demoUser.uid) {
      collisions.push(
        `Auth email collision: email "${demoUser.email}" already belongs to UID "${emailMatch.uid}", expected UID "${demoUser.uid}".`
      );
      userHasCollision = true;
    }

    if (!userHasCollision) {
      if (uidMatch && emailMatch) {
        authExisting += 1;
      } else if (!uidMatch && !emailMatch) {
        authUsersToCreate.push(demoUser);
      } else {
        collisions.push(
          `Auth state mismatch for "${demoUser.uid}" / "${demoUser.email}". Aborting for safety.`
        );
      }
    }
  }

  // Preflight Firestore users/{demoUid} and admins/{demoUid} before any writes
  const demoUserDocRefs = DEMO_USERS.map((u) => db.collection('users').doc(u.uid));
  const demoAdminMarkerRefs = DEMO_USERS.map((u) => db.collection('admins').doc(u.uid));
  const [demoUserSnaps, demoAdminSnaps] = await Promise.all([
    db.getAll(...demoUserDocRefs),
    db.getAll(...demoAdminMarkerRefs),
  ]);

  DEMO_USERS.forEach((demoUser, idx) => {
    const userSnap = demoUserSnaps[idx];
    if (userSnap.exists) {
      const data = userSnap.data() as { email?: string; role?: string } | undefined;
      const docEmailLower = (data?.email || '').trim().toLowerCase();
      if (docEmailLower !== demoUser.email.trim().toLowerCase()) {
        collisions.push(
          `Firestore collision: "users/${demoUser.uid}" already exists with email "${data?.email || '(none)'}", expected "${demoUser.email}".`
        );
      }
      if (data?.role && data.role !== 'user') {
        collisions.push(
          `Firestore privilege collision: "users/${demoUser.uid}" has role "${data.role}", expected "user".`
        );
      }
    }

    if (demoAdminSnaps[idx].exists) {
      collisions.push(
        `Firestore admin marker collision: "admins/${demoUser.uid}" already exists. Refusing to treat an admin account as a demo user.`
      );
    }
  });

  if (collisions.length > 0) {
    throw new Error(
      `Seed preflight failed with ${collisions.length} collision(s). No Auth users or Firestore documents were created or modified:\n` +
        collisions.map((msg) => `  - ${msg}`).join('\n')
    );
  }

  console.log(
    `\nPreflight PASSED: ${authExisting} existing demo Auth account(s) matched, ${authUsersToCreate.length} to create, 0 collisions.`
  );

  // 2. Create only the missing demo Auth accounts (role: 'user', never admin)
  let authCreated = 0;
  for (const demoUser of authUsersToCreate) {
    // Generate an unlogged random password so demo accounts cannot be accessed with a weak static password
    const randomPassword = crypto.randomBytes(24).toString('base64url');
    await auth.createUser({
      uid: demoUser.uid,
      email: demoUser.email,
      password: randomPassword,
      displayName: demoUser.name,
      emailVerified: false,
      disabled: false,
    });
    authCreated += 1;
  }

  // Helper to write documents idempotently without overwriting existing documents
  const writeCollection = async (
    collectionName: string,
    entries: Array<{ id: string; data: Record<string, unknown> }>
  ): Promise<{ created: number; skipped: number }> => {
    let created = 0;
    let skipped = 0;
    const refs = entries.map((e) => db.collection(collectionName).doc(e.id));
    const snaps = await db.getAll(...refs);

    const batch = db.batch();
    let pendingOps = 0;
    snaps.forEach((snap, idx) => {
      if (snap.exists) {
        skipped += 1;
      } else {
        batch.set(refs[idx], entries[idx].data);
        created += 1;
        pendingOps += 1;
      }
    });

    if (pendingOps > 0) {
      await batch.commit();
    }
    return { created, skipped };
  };

  const nowTs = Timestamp.fromDate(new Date());

  const userRes = await writeCollection(
    'users',
    dataset.users.map((u) => ({
      id: u.uid,
      data: {
        uid: u.uid,
        name: u.name,
        email: u.email,
        role: 'user',
        status: 'active',
        bio: u.bio,
        githubUsername: u.githubUsername,
        createdAt: nowTs,
        updatedAt: nowTs,
      },
    }))
  );

  const repoRes = await writeCollection(
    'repositories',
    dataset.repositories.map((r) => {
      const ts = Timestamp.fromDate(daysAgoDate(r.daysAgo));
      return {
        id: r.repositoryId,
        data: {
          repositoryId: r.repositoryId,
          userId: r.userId,
          githubUrl: r.githubUrl,
          owner: r.owner,
          name: r.name,
          description: r.description,
          primaryLanguage: r.primaryLanguage,
          defaultBranch: r.defaultBranch,
          latestCommitSha: r.latestCommitSha,
          starsCount: r.starsCount,
          forksCount: r.forksCount,
          openIssuesCount: r.openIssuesCount,
          topics: r.topics,
          notes: r.notes,
          createdAt: ts,
          updatedAt: ts,
        },
      };
    })
  );

  const jobRes = await writeCollection(
    'analysisJobs',
    dataset.analysisJobs.map((j) => {
      const ts = Timestamp.fromDate(daysAgoDate(j.daysAgo));
      return {
        id: j.jobId,
        data: {
          jobId: j.jobId,
          repositoryId: j.repositoryId,
          repositoryName: j.repositoryName,
          userId: j.userId,
          commitSha: j.commitSha,
          status: j.status,
          ...(j.errorCode ? { errorCode: j.errorCode } : {}),
          requestedScope: j.requestedScope,
          startedAt: j.startedAtDaysAgo !== null ? Timestamp.fromDate(daysAgoDate(j.startedAtDaysAgo)) : null,
          completedAt: j.completedAtDaysAgo !== null ? Timestamp.fromDate(daysAgoDate(j.completedAtDaysAgo)) : null,
          createdAt: ts,
          updatedAt: ts,
        },
      };
    })
  );

  const rptRes = await writeCollection(
    'analysisReports',
    dataset.analysisReports.map((r) => {
      const ts = Timestamp.fromDate(daysAgoDate(r.daysAgo));
      return {
        id: r.reportId,
        data: {
          reportId: r.reportId,
          repositoryId: r.repositoryId,
          repositoryName: r.repositoryName,
          userId: r.userId,
          jobId: r.jobId,
          title: r.title,
          summary: r.summary,
          personalNotes: r.personalNotes,
          status: r.status,
          commitSha: r.commitSha,
          branch: r.branch,
          languages: r.languages,
          frameworks: r.frameworks,
          architectureData: r.architectureData,
          onboardingGuide: r.onboardingGuide,
          createdAt: ts,
          updatedAt: ts,
        },
      };
    })
  );

  const fileRes = await writeCollection(
    'fileAnalyses',
    dataset.fileAnalyses.map((f) => ({
      id: f.fileAnalysisId,
      data: {
        fileAnalysisId: f.fileAnalysisId,
        reportId: f.reportId,
        repositoryId: f.repositoryId,
        userId: f.userId,
        filePath: f.filePath,
        summary: f.summary,
        detectedType: f.detectedType,
        sizeBytes: f.sizeBytes,
        createdAt: Timestamp.fromDate(daysAgoDate(f.daysAgo)),
      },
    }))
  );

  const convRes = await writeCollection(
    'conversations',
    dataset.conversations.map((c) => {
      const ts = Timestamp.fromDate(daysAgoDate(c.daysAgo));
      return {
        id: c.conversationId,
        data: {
          conversationId: c.conversationId,
          userId: c.userId,
          repositoryId: c.repositoryId,
          repositoryName: c.repositoryName,
          title: c.title,
          lastMessagePreview: c.lastMessagePreview,
          messageCount: c.messageCount,
          createdAt: ts,
          updatedAt: ts,
        },
      };
    })
  );

  const msgRes = await writeCollection(
    'messages',
    dataset.messages.map((m) => {
      const ts = Timestamp.fromDate(daysAgoDate(m.daysAgo));
      return {
        id: m.messageId,
        data: {
          messageId: m.messageId,
          conversationId: m.conversationId,
          userId: m.userId,
          sender: m.sender,
          content: m.content,
          sourceReferences: m.sourceReferences,
          createdAt: ts,
          updatedAt: ts,
        },
      };
    })
  );

  const actRes = await writeCollection(
    'activityHistory',
    dataset.activityHistory.map((a) => ({
      id: a.activityId,
      data: {
        activityId: a.activityId,
        userId: a.userId,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        summary: a.summary,
        createdAt: Timestamp.fromDate(daysAgoDate(a.daysAgo)),
      },
    }))
  );

  console.log('\nSeed results (idempotent):');
  console.log(`  auth demo users : ${authCreated} created, ${authExisting} already existed`);
  console.log(`  users           : ${userRes.created} created, ${userRes.skipped} skipped`);
  console.log(`  repositories    : ${repoRes.created} created, ${repoRes.skipped} skipped`);
  console.log(`  analysisJobs    : ${jobRes.created} created, ${jobRes.skipped} skipped`);
  console.log(`  analysisReports : ${rptRes.created} created, ${rptRes.skipped} skipped`);
  console.log(`  fileAnalyses    : ${fileRes.created} created, ${fileRes.skipped} skipped`);
  console.log(`  conversations   : ${convRes.created} created, ${convRes.skipped} skipped`);
  console.log(`  messages        : ${msgRes.created} created, ${msgRes.skipped} skipped`);
  console.log(`  activityHistory : ${actRes.created} created, ${actRes.skipped} skipped`);
}

async function main(): Promise<void> {
  if (isDryRun) {
    await runDryRun();
  } else {
    await runLiveSeed();
  }
}

main().catch((err) => {
  console.error('\nSeed script error:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
