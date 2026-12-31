# RepoGuide Security Specification & Invariants

## 1. Data Invariants
1. Every user-owned document (`repositories`, `analysisJobs`, `analysisReports`, `fileAnalyses`, `conversations`, `messages`, `activityHistory`) contains an immutable `userId` matching the authenticated owner (`request.auth.uid`).
2. Newly registered users in `users/{userId}` MUST receive `role: "user"` and `status: "active"`. Users can never escalate their own `role` or `status`, nor write to `/admins/{adminUid}`.
3. Administrator status is granted exclusively via verified email match (`request.auth.token.email_verified == true && request.auth.token.email == '70202973@student.uol.edu.pk'`) or an existing `/admins/{uid}` marker document created by an existing administrator.
4. Every child document verifies its parent exists and belongs to the same user (`analysisJobs.repositoryId`, `analysisReports.repositoryId`/`jobId`, `fileAnalyses.reportId`/`repositoryId`, `conversations.repositoryId`, `messages.conversationId`).
5. Every `githubUrl` MUST strictly match `^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$`.
6. Every `createdAt` and `updatedAt` timestamp MUST equal `request.time`.
7. Every document ID path variable is validated with `isValidId()` on single-document operations (`get`, `create`, `update`, `delete`).
8. Every `allow list` query enforces ownership or admin scope on `resource.data`.
9. `activityHistory` records are append-only (no client updates or deletes by standard users).
10. AI-generated summary/onboarding fields on `analysisReports` cannot be falsely flagged as completed AI outputs from standard client creation (`status` on create must be `queued` or `pending`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Registration**: Creating `/users/attacker` with `{ role: "admin" }` → `PERMISSION_DENIED`.
2. **Self-Role Escalation**: Updating `/users/userA` with `{ role: "admin", updatedAt: serverTimestamp() }` → `PERMISSION_DENIED`.
3. **Spoofed Admin Email (Unverified)**: Reading `/users` with `email: "70202973@student.uol.edu.pk", email_verified: false` → `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: Creating `/repositories/repo1` with extra key `isVerified: true` → `PERMISSION_DENIED`.
5. **Cross-User Repo Read**: Getting `/repositories/userB_repo` as `userA` → `PERMISSION_DENIED`.
6. **Cross-User List Scraping**: Listing `/repositories` without `where('userId', '==', auth.uid)` → `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/repositories/` with a 200-char ID or invalid characters (`foo$bar`) → `PERMISSION_DENIED`.
8. **Malicious GitHub URL Scheme**: Creating `/repositories/r1` with `githubUrl: "javascript:alert(1)"` or `"http://127.0.0.1/admin"` → `PERMISSION_DENIED`.
9. **Orphaned Analysis Job**: Creating `/analysisJobs/j1` pointing to non-existent or another user's `repositoryId` → `PERMISSION_DENIED`.
10. **Forged Timestamp**: Creating `/conversations/c1` with client-supplied past `createdAt` timestamp → `PERMISSION_DENIED`.
11. **Value Poisoning on Update**: Updating `/conversations/c1` with `title` exceeding 180 chars or non-string → `PERMISSION_DENIED`.
12. **Activity Log Tampering**: Updating or deleting an `/activityHistory/a1` document as a regular user → `PERMISSION_DENIED`.
