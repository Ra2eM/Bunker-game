# Ashfall Bunker Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A `UserProfile` at `/users/{userId}` can only be read (`get`), created, or updated by the verified user whose `request.auth.uid == userId`. Blanket `list` on `/users` is denied.
2. **Master Gate on Cloud Saves**: Every `CloudSaveSlot` under `/users/{userId}/saves/{saveId}` requires an existing parent `/users/{userId}` whose `uid == request.auth.uid` and `ownerId == request.auth.uid`.
3. **Immutable Ownership & Creation Timestamps**: `uid`, `email`, `ownerId`, and `createdAt` cannot be modified after document creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Native Map Storage & Array Bounds**: `world` must be a valid Firestore map containing all required `WorldState` sections, with bounded lists (`survivors`, `bunkers`, `shops`, `containers`).
5. **Action-Based Updates**: Updates to `/users/{userId}` may only modify `displayName`, `photoURL`, `bestDay`, `bestRescued`, and `updatedAt`. Updates to `/users/{userId}/saves/{saveId}` may only run `overwriteSave` or `renameSave` keysets.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/users/userA/saves/autosave` with `request.auth == null`.
2. **Unverified Email Write**: Create `/users/userA` with `request.auth.token.email_verified == false`.
3. **Cross-User Profile Read (PII Leak)**: UserB (`uid: 'userB'`) calls `get` on `/users/userA`.
4. **User Directory Scrape**: Any authenticated user runs `list` on `/users`.
5. **Identity Spoofing on Profile Create**: UserB creates `/users/userB` with `{ uid: 'userA', ... }`.
6. **Shadow Ghost Field on Save Create**: UserA creates `/users/userA/saves/slot1` including extra field `isAdmin: true`.
7. **Orphaned Save (Missing Master Gate)**: UserA creates `/users/userA/saves/slot1` before `/users/userA` exists.
8. **Cross-Owner Save Injection**: UserB creates `/users/userA/saves/slot1` with `ownerId: 'userB'`.
9. **ID Poisoning**: UserA creates `/users/userA/saves/invalid$id!` or a 200-char `saveId`.
10. **Client Timestamp Forgery**: UserA creates `/users/userA/saves/slot1` with a hardcoded past `createdAt` instead of `request.time`.
11. **Immutable Field Mutation**: UserA updates `/users/userA/saves/slot1` changing `ownerId` or `createdAt`.
12. **Type/Value Poisoning on Update**: UserA updates `/users/userA/saves/slot1` setting `slotName` to a 500-char string or `world` to a plain JSON string instead of a map.
