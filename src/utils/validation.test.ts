import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsUrl,
  buildTelHref,
  checkSosCooldown,
  computeDashboardStats,
  filterAndSortAlerts,
  isSafeHrefUrl,
  sanitizeSosMessage,
  validateContactForm,
  validateCoordinates,
  validateProfileForm,
  validateRegistrationForm,
} from './validation';
import type { EmergencyContact, SosAlert } from '../types/safety';

test('registration validation enforces password strength, matching, and terms', () => {
  const bad = validateRegistrationForm({
    fullName: 'A',
    email: 'invalid-email',
    phone: '123',
    password: 'weak',
    confirmPassword: 'different',
    acceptedTerms: false,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.fullName);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.password);
  assert.ok(bad.errors.confirmPassword);
  assert.ok(bad.errors.acceptedTerms);

  const good = validateRegistrationForm({
    fullName: 'Aarav Sharma',
    email: 'aarav@example.com',
    phone: '+91 98765 43210',
    password: 'SafePassword1',
    confirmPassword: 'SafePassword1',
    acceptedTerms: true,
  });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('contact validation validates phone numbers and relationship', () => {
  const invalid = validateContactForm({
    name: 'Priya',
    phone: 'abc',
    email: 'not-an-email',
    relationship: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.relationship);

  const valid = validateContactForm({
    name: 'Priya Nair',
    phone: '+91-98111-22334',
    email: '',
    relationship: 'Sister',
  });
  assert.equal(valid.valid, true);
});

test('URL safety blocks javascript: and data: schemes', () => {
  assert.equal(isSafeHrefUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHrefUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHrefUrl('https://example.com/avatar.png'), true);
  assert.equal(isSafeHrefUrl('/assets/avatar.png'), true);

  const badProfile = validateProfileForm({
    fullName: 'Test User',
    phone: '+91 9876543210',
    photoURL: 'javascript:alert(1)',
  });
  assert.equal(badProfile.valid, false);
  assert.ok(badProfile.errors.photoURL);
});

test('SOS cooldown blocks rapid duplicate triggers and opens after interval', () => {
  const now = 1_700_000_000_000;
  const blocked = checkSosCooldown(now - 10_000, 30, now);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remainingSeconds, 20);

  const allowed = checkSosCooldown(now - 31_000, 30, now);
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.remainingSeconds, 0);
});

test('coordinate bounds and Google Maps URL formatting', () => {
  assert.equal(validateCoordinates(28.6139, 77.209), true);
  assert.equal(validateCoordinates(null, null), true);
  assert.equal(validateCoordinates(91, 77), false);
  assert.equal(validateCoordinates(28, -181), false);
  assert.equal(
    buildGoogleMapsUrl(28.6139391, 77.2090212),
    'https://www.google.com/maps?q=28.613939,77.209021',
  );
});

test('dashboard statistics and alert filtering work accurately', () => {
  const now = new Date('2026-12-01T10:00:00Z').getTime();
  const alerts: SosAlert[] = [
    {
      alertId: 'a1',
      userId: 'u1',
      userName: 'Aarav',
      userPhone: '+91 9876543210',
      status: 'Active',
      alertType: 'SOS Emergency',
      message: 'Need help near Metro station',
      createdAt: new Date(now - 60_000),
      updatedAt: new Date(now - 60_000),
    },
    {
      alertId: 'a2',
      userId: 'u1',
      userName: 'Aarav',
      userPhone: '+91 9876543210',
      status: 'Resolved',
      alertType: 'Medical',
      message: 'Reached clinic safely',
      createdAt: new Date(now - 10 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(now - 10 * 24 * 60 * 60 * 1000),
    },
  ];
  const contacts: EmergencyContact[] = [
    {
      contactId: 'c1',
      ownerUid: 'u1',
      name: 'Mom',
      phone: '+91 9999988888',
      relationship: 'Mother',
      isPrimary: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const stats = computeDashboardStats(alerts, contacts);
  assert.deepEqual(stats, {
    totalAlerts: 2,
    activeAlerts: 1,
    resolvedAlerts: 1,
    totalContacts: 1,
  });

  const activeOnly = filterAndSortAlerts(alerts, { status: 'Active', nowMs: now });
  assert.equal(activeOnly.length, 1);
  assert.equal(activeOnly[0].alertId, 'a1');

  const recent7d = filterAndSortAlerts(alerts, { dateRange: '7d', nowMs: now });
  assert.equal(recent7d.length, 1);
  assert.equal(recent7d[0].alertId, 'a1');

  const queryMatch = filterAndSortAlerts(alerts, { query: 'clinic', nowMs: now });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].alertId, 'a2');
});

test('sanitizeSosMessage caps length and buildTelHref strips unsafe characters', () => {
  assert.equal(sanitizeSosMessage('   '), null);
  assert.equal(sanitizeSosMessage('x'.repeat(600))?.length, 500);
  assert.equal(buildTelHref('+91 (987) 654-3210'), 'tel:+919876543210');
});
