# SCHOOLNEX Security Specification

## 1. Data Invariants
1. Every school document under `/schools/{schoolId}` must have a valid `ownerUid` matching the creating authenticated user (`request.auth.uid`).
2. Every workspace partition under `/schools/{schoolId}/partitions/{sectionKey}` (`directory`, `academics`, `finance`, `operations`, `automation`) must belong to an existing parent school and pass parent-gate ownership (`ownerUid == request.auth.uid`) or verified admin access.
3. Every audit entry under `/schools/{schoolId}/auditLogs/{logId}` is append-only (no update or delete) and must bind `actorUid == request.auth.uid` and `createdAt == request.time`.
4. User PII (`email`, `phone`) is strictly isolated in `/users/{userId}/private/{docId}` and readable/writable only by `request.auth.uid == userId` or verified admin.
5. Users cannot self-assign admin privileges via `/users/{userId}` or write to `/admins/{adminId}`.
6. All document IDs (`userId`, `schoolId`, `sectionKey`, `logId`) must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
7. All timestamps (`createdAt`, `updatedAt`) on writes must equal server `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/schools/school_abc`.
2. Unauthenticated write to `/schools/school_abc/partitions/directory`.
3. Cross-tenant read: User B reading User A's `/schools/school_A/partitions/finance`.
4. Cross-tenant write: User B mutating User A's `/schools/school_A`.
5. Identity spoofing: User A creating `/schools/school_new` with `ownerUid: "user_B"`.
6. Shadow field injection: Creating `/users/user_A` with extra field `isAdmin: true`.
7. Email spoofing: Accessing admin path with unverified email `email_verified: false`.
8. PII leak: User B reading `/users/user_A/private/info`.
9. Audit tampering: Attempting `update` or `delete` on `/schools/school_A/auditLogs/log_1`.
10. Timestamp forgery: Creating `/schools/school_A/auditLogs/log_2` with client-supplied `createdAt: "2020-01-01T00:00:00Z"`.
11. ID poisoning: Writing `/schools/` with a 500-character document ID containing invalid symbols.
12. Blanket list scrape: Executing `list` query on `/schools` without `ownerUid == request.auth.uid`.
