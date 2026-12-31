# HACKNET Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. Every document lives under `/users/{userId}/...` and requires `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
2. `ownerId` MUST match both the path `{userId}` and `request.auth.uid` on create, and MUST remain immutable on update.
3. All timestamp fields (`createdAt`, `updatedAt`) MUST equal `request.time` on create/update; `createdAt` is immutable after creation.
4. No arbitrary/shadow fields are allowed: `keys().hasAll(...)` + `keys().hasOnly(...)` on create, and `diff(existing()).affectedKeys().hasOnly(...)` on update.
5. `runtimeEvents` are append-only by the owner (no client updates allowed; owner may delete their own events to clear history).
6. All path IDs (`userId`, `profileId`, `eventId`) MUST match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
7. Default-deny catch-all closes every unspecified path (`match /{document=**} { allow read, write: if false; }`).
8. All `list` rules enforce `resource.data.ownerId == request.auth.uid` directly in the rule (never delegated to client queries).

## 2. "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/alice/private/rigSettings`.
2. **Cross-user read** of `/users/alice/private/rigSettings` while signed in as `bob`.
3. **Cross-user list** of `/users/alice/auditProfiles` while signed in as `bob`.
4. **Unverified email write** (`email_verified: false`) to `/users/alice/private/rigSettings`.
5. **Identity spoofing on create**: `ownerId: "alice"` while signed in as `bob` at `/users/bob/auditProfiles/p1`.
6. **Shadow field injection**: adding `isAdmin: true` to `RigSettings` create/update payload.
7. **Duration boundary violation**: `duration: 9999` or `duration: 0` in `RigSettings`.
8. **Invalid URI scheme**: `apiBase: "javascript:alert(1)"` in `RigSettings`.
9. **Spoofed timestamp**: client-supplied `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **Immutable field overwrite**: updating `ownerId` or `createdAt` on an existing `AuditProfile`.
11. **RuntimeEvent tampering**: calling `update` on an existing `/users/alice/runtimeEvents/e1` document.
12. **ID poisoning**: creating `/users/alice/auditProfiles/` with a 500-character or special-character (`../bad`) document ID.
