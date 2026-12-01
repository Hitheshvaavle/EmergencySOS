# Firestore Security Rules Specification

## 1. Data Invariants
1. **Identity Isolation**: Users can only read, create, update, or delete their own `users/{uid}`, `appSettings/{uid}`, `emergencyContacts/{contactId}`, `sosAlerts/{alertId}`, and `notifications/{notificationId}` documents unless the caller is a verified administrator.
2. **No Self-Assigned Admin**: Users cannot create their profile with `role: "admin"`, cannot update `role` or `isActive` on their own `users/{uid}` document, and cannot write to `/admins/{uid}` unless already a verified administrator.
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerUid`, `userId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Schema Enforcement**: Every write requires `keys().hasAll(...) && keys().hasOnly(...)`, strict types, string `.size()` bounds, and numeric coordinate bounds (`latitude` in `[-90, 90]`, `longitude` in `[-180, 180]`).
5. **Terminal Status Locking**: Once an `sosAlerts` record reaches `"Resolved"` or `"Cancelled"`, non-admin users cannot mutate it again.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Elevation at Registration**: `POST /users/{uid}` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
2. **Role Escalation Update**: `PATCH /users/{uid}` changing `role` from `"user"` to `"admin"` -> `PERMISSION_DENIED`.
3. **Self-Reactivation**: Suspended user (`isActive: false`) updating `isActive: true` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `POST /emergencyContacts/{id}` including extra `"isVerified": true` -> `PERMISSION_DENIED`.
5. **Cross-Tenant Contact Read**: User B reading User A's `emergencyContacts` -> `PERMISSION_DENIED`.
6. **Cross-Tenant Alert Forgery**: User B creating `sosAlerts/{id}` with `userId: UserA` -> `PERMISSION_DENIED`.
7. **Timestamp Spoofing**: Creating an SOS alert with a backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Coordinate Out-of-Range Poisoning**: Creating an SOS alert with `latitude: 999` -> `PERMISSION_DENIED`.
9. **Resource Exhaustion String**: Injecting a 10KB string into `message` or `contactId` -> `PERMISSION_DENIED`.
10. **Terminal State Re-opening**: Non-admin changing a `"Resolved"` SOS alert back to `"Active"` -> `PERMISSION_DENIED`.
11. **Unverified Admin Email Spoof**: Request with `email == "vaavlehema@gmail.com"` and `email_verified == false` -> `PERMISSION_DENIED`.
12. **Blanket List Query**: Unauthenticated or non-owner `list` query on `sosAlerts`, `emergencyContacts`, or `notifications` -> `PERMISSION_DENIED`.
