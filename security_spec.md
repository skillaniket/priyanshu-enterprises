# Security Specification — Priyanshu Enterprises Admin Panel & Portal

## 1. Data Invariants
1. **Identity Integrity (`ownerId` / `uid`)**: Every `serviceRequests`, `courierShipments`, `publicTracking`, and `contactInquiries` document created by a user must carry `ownerId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. **Admin Role Isolation**: Only verified `pccafe.ald@gmail.com` or UIDs registered in `/admins/{uid}` satisfy `isAdmin()`. Non-admins cannot grant themselves admin roles, modify admin records, or read/list other customers' PII.
3. **Immutable Ownership & Timestamps**: `ownerId`, `createdAt` (and `trackingId` on courier records) cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Terminal & Controlled State Transitions**: Customers create `serviceRequests` with `status == 'Submitted'`, `courierShipments` with `currentStatus == 'Booked'`, and `contactInquiries` with `status == 'New'`. Only admins can advance statuses, add `adminNotes`, or set `ackNumber`. Completed/Delivered terminal records are locked against non-admin updates.
5. **Zero-PII Public Tracking Separation**: `publicTracking/{trackingId}` omits sender/receiver names and mobile numbers, denies `list` (preventing enumeration), permits `get` only for valid tracking IDs, and requires atomic existence of `courierShipments/{trackingId}` via `existsAfter()`.
6. **Zero-PII Rate Configuration Isolation**: `/portalSettings/rates` contains only public courier slab pricing and service fees, allows single-doc `get` (`allow list: if false`), and restricts all writes/deletes strictly to verified `isAdmin()` with `updatedBy == request.auth.uid` and `updatedAt == request.time`.

## 2. "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Service Create**: `POST /serviceRequests/req1` with `auth: null` -> Denied (not signed in).
2. **Unverified Email Admin Spoof**: `GET /serviceRequests` with `auth: { uid: 'x', token: { email: 'pccafe.ald@gmail.com', email_verified: false } }` -> Denied (`email_verified == true` required).
3. **Self-Admin Privilege Escalation**: `SET /admins/attackerUid` with `auth: { uid: 'attackerUid' }` -> Denied (only existing `isAdmin()` can write `/admins`).
4. **Shadow / Ghost Field Injection**: `SET /serviceRequests/req1` including extra key `isAdminApproved: true` -> Denied (`hasOnly(...)` schema check).
5. **Owner Spoofing on Create**: `SET /serviceRequests/req1` with `ownerId: 'victimUid'` while signed in as `'attackerUid'` -> Denied (`ownerId == request.auth.uid`).
6. **Status Shortcutting on Create**: Non-admin creates `/serviceRequests/req1` with `status: 'Completed'` -> Denied (`status == 'Submitted'`).
7. **Timestamp Forgery**: `SET /contactInquiries/inq1` with client-supplied past `createdAt` -> Denied (`createdAt == request.time`).
8. **ID Path Poisoning (Oversized/Invalid ID)**: `SET /serviceRequests/bad$id_over_128_chars...` -> Denied (`isValidId(requestId)`).
9. **Blanket List Scraping**: Non-admin runs `collection(db, 'serviceRequests')` without `where('ownerId', '==', uid)` -> Denied (`allow list` checks `resource.data.ownerId == request.auth.uid`).
10. **PII Leak via Cross-User Get**: Non-admin user A reads `/courierShipments/PE123456IN` owned by user B -> Denied (`get` checks `ownerId` or `isAdmin()`).
11. **Public Tracking List Scraping**: Visitor runs `getDocs(collection(db, 'publicTracking'))` -> Denied (`allow list: if false`).
12. **Type/Size Poisoning or Non-Admin Rate Tampering**: Non-admin attempts `SET /portalSettings/rates` or admin injects arbitrary keys/oversized arrays -> Denied (`isValidRateSettings` + `isAdmin()`).
