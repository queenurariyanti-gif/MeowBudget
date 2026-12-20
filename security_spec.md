# MeowBudget Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Strict Ownership & Email Verification**: Every document under `/users/{userId}` (including `/categories/{categoryId}` and `/transactions/{transactionId}`) belongs exclusively to `userId` where `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
2. **PII Isolation**: User `email` and `displayName` reside strictly in `/users/{userId}`. Collection-level `list` on `/users` is forbidden; only the owner can `get`, `create`, or `update` their own profile document.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, and `createdAt` can never change after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Relational Integrity**: Expense transactions (`type == 'expense'`) must reference a valid existing (or batch-created via `existsAfter`) category document under the same `/users/{userId}/categories/{categoryId}`. Income transactions (`type == 'income'`) must carry an empty `categoryId == ""`.
5. **Temporal Key Consistency**: `monthKey` (`YYYY-MM`) must strictly equal the first 7 characters of `date` (`YYYY-MM-DD`).
6. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), strict types, string `.size()` limits matching `firebase-blueprint.json`, numeric ranges (`amount > 0`, `monthlyBudget >= 0`, `limit >= 0`, `paletteIndex` integer 0..7), and regex-guarded document IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return `PERMISSION_DENIED`)

1. **Unauthenticated Read**: `GET /users/alice/transactions/tx_1` with `auth: null`.
2. **Unverified Email Spoof**: `CREATE /users/alice` with `auth: { uid: 'alice', token: { email: 'alice@gmail.com', email_verified: false } }`.
3. **Cross-User Profile Read (PII Leak)**: `GET /users/alice` by `auth.uid == 'bob'`.
4. **User Enumeration**: `LIST /users` by any authenticated user.
5. **Identity Spoofing on Transaction Create**: `CREATE /users/alice/transactions/tx_evil` with `{ ownerId: 'bob', ... }` by `alice`.
6. **Shadow Field Injection on Create**: `CREATE /users/alice/categories/cat_shadow` containing extra field `{ isAdmin: true }`.
7. **Shadow Field Update (Ghost Key)**: `UPDATE /users/alice` adding `{ role: 'admin' }`.
8. **ID Poisoning**: `CREATE /users/alice/transactions/${'a'.repeat(200)}` (exceeds 128 chars) or ID with slashes/invalid chars (`tx$bad`).
9. **Client Timestamp Tampering**: `CREATE /users/alice/transactions/tx_time` with `createdAt: Timestamp(2020-01-01)`.
10. **Negative / Zero Amount Poisoning**: `CREATE /users/alice/transactions/tx_neg` with `{ type: 'expense', amount: -50000, ... }`.
11. **Orphaned Expense Category**: `CREATE /users/alice/transactions/tx_orphan` with `{ type: 'expense', categoryId: 'non_existent_cat', ... }`.
12. **Date / MonthKey Mismatch & Value Poisoning**: `CREATE /users/alice/transactions/tx_bad_date` with `{ date: '2026-12-10', monthKey: '2025-01', title: 'x'.repeat(500) }`.

## 3. Red Team Audit Summary

- All 12 attack vectors are explicitly blocked by `DRAFT_firestore.rules` -> `firestore.rules`.
- `allow list` on `categories` and `transactions` enforces `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
- No blanket `isSignedIn()` reads exist anywhere in the ruleset.
- `isValidUser`, `isValidCategory`, and `isValidTransaction` guard both `create` and `update` operations.
- All document deletes are strictly gated by `isOwner(userId) && isValidId(...)` without referencing `request.resource`.
