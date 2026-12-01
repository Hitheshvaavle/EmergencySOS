import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('firestore.rules enforces global deny-all catch-all and Eight Pillars guards', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('match /{document=**} {\n      allow read, write: if false;\n    }'));
  assert.ok(rulesText.includes('isValidUserProfile'));
  assert.ok(rulesText.includes('isValidEmergencyContact'));
  assert.ok(rulesText.includes('isValidSosAlert'));
  assert.ok(rulesText.includes('isValidNotification'));
  assert.ok(rulesText.includes('isValidAppSettings'));
});

test('Dirty Dozen safeguards are encoded in firestore.rules', () => {
  // 1 & 2: No self-elevation to admin
  assert.ok(rulesText.includes("incoming().role == 'user' || (incoming().role == 'admin' && isBootstrappedAdmin())"));
  assert.ok(rulesText.includes('incoming().role == existing().role'));
  // 3: No self-reactivation when suspended
  assert.ok(rulesText.includes('existing().isActive == true'));
  assert.ok(rulesText.includes('incoming().isActive == existing().isActive'));
  // 4: Strict keys().hasOnly()
  assert.ok(rulesText.includes('data.keys().hasOnly('));
  // 7: Server timestamp checks
  assert.ok(rulesText.includes('incoming().createdAt == request.time'));
  assert.ok(rulesText.includes('incoming().updatedAt == request.time'));
  // 8: Coordinate bounds
  assert.ok(rulesText.includes('data.latitude >= -90 && data.latitude <= 90'));
  assert.ok(rulesText.includes('data.longitude >= -180 && data.longitude <= 180'));
  // 10: Terminal status locking for non-admins
  assert.ok(rulesText.includes("existing().status in ['Active', 'Acknowledged']"));
  // 11: Email verified guard for bootstrapped admin
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  // 12: List query resource.data enforcement
  assert.ok(rulesText.includes('resource.data.ownerUid == request.auth.uid'));
  assert.ok(rulesText.includes('resource.data.userId == request.auth.uid'));
});
