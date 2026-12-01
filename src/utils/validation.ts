import type {
  AlertStatus,
  AlertType,
  DashboardStats,
  EmergencyContact,
  SosAlert,
} from '../types/safety';

export const PHONE_REGEX = /^\+?[0-9\-()\s]{7,20}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export const ALLOWED_ALERT_STATUSES: AlertStatus[] = [
  'Active',
  'Acknowledged',
  'Resolved',
  'Cancelled',
];

export const ALLOWED_ALERT_TYPES: AlertType[] = [
  'SOS Emergency',
  'Medical',
  'Personal Safety',
  'Roadside',
];

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function isSafeHrefUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateRegistrationForm(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();

  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Full name must be between 2 and 100 characters.';
  }
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    errors.email = 'Enter a valid email address.';
  }
  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Enter a valid phone number (7 to 20 digits/symbols).';
  }
  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  } else if (!/[A-Z]/.test(input.password) || !/[0-9]/.test(input.password)) {
    errors.password = 'Password must include at least one uppercase letter and one number.';
  }
  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  if (!input.acceptedTerms) {
    errors.acceptedTerms = 'You must accept the Terms of Service and Safety Notice.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateLoginForm(input: {
  email: string;
  password: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!EMAIL_REGEX.test(input.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!input.password || input.password.length < 1) {
    errors.password = 'Enter your password.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateContactForm(input: {
  name: string;
  phone: string;
  email?: string;
  relationship: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const phone = input.phone.trim();
  const email = (input.email ?? '').trim();
  const relationship = input.relationship.trim();

  if (name.length < 2 || name.length > 100) {
    errors.name = 'Contact name must be between 2 and 100 characters.';
  }
  if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Enter a valid phone number (e.g., +91 98765 43210).';
  }
  if (email && (!EMAIL_REGEX.test(email) || email.length > 254)) {
    errors.email = 'Enter a valid email address or leave blank.';
  }
  if (relationship.length < 2 || relationship.length > 60) {
    errors.relationship = 'Specify the relationship (2 to 60 characters).';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateProfileForm(input: {
  fullName: string;
  phone: string;
  photoURL?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const photoURL = (input.photoURL ?? '').trim();

  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Full name must be between 2 and 100 characters.';
  }
  if (phone && !PHONE_REGEX.test(phone)) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (photoURL) {
    if (photoURL.length > 1024) {
      errors.photoURL = 'Photo URL must be 1024 characters or fewer.';
    } else if (!isSafeHrefUrl(photoURL)) {
      errors.photoURL = 'Photo URL must start with https://, http://, or /.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function sanitizeSosMessage(message: string | undefined | null): string | null {
  if (!message) return null;
  const trimmed = message.trim().slice(0, 500);
  return trimmed.length > 0 ? trimmed : null;
}

export function buildGoogleMapsUrl(latitude: number, longitude: number): string {
  const lat = Number(latitude.toFixed(6));
  const lng = Number(longitude.toFixed(6));
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export function validateCoordinates(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): boolean {
  if (latitude == null && longitude == null) return true;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return false;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

export function checkSosCooldown(
  lastTriggeredAtMs: number | null,
  cooldownSeconds: number,
  nowMs: number = Date.now(),
): { allowed: boolean; remainingSeconds: number } {
  if (!lastTriggeredAtMs || cooldownSeconds <= 0) {
    return { allowed: true, remainingSeconds: 0 };
  }
  const elapsedSeconds = (nowMs - lastTriggeredAtMs) / 1000;
  if (elapsedSeconds >= cooldownSeconds) {
    return { allowed: true, remainingSeconds: 0 };
  }
  return {
    allowed: false,
    remainingSeconds: Math.ceil(cooldownSeconds - elapsedSeconds),
  };
}

export function computeDashboardStats(
  alerts: SosAlert[],
  contacts: EmergencyContact[],
): DashboardStats {
  return {
    totalAlerts: alerts.length,
    activeAlerts: alerts.filter(
      (a) => a.status === 'Active' || a.status === 'Acknowledged',
    ).length,
    resolvedAlerts: alerts.filter((a) => a.status === 'Resolved').length,
    totalContacts: contacts.length,
  };
}

export type DateRangeFilter = 'all' | 'today' | '7d' | '30d';

export function filterAndSortAlerts(
  alerts: SosAlert[],
  filters: {
    query?: string;
    status?: AlertStatus | 'All';
    dateRange?: DateRangeFilter;
    nowMs?: number;
  },
): SosAlert[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const status = filters.status ?? 'All';
  const dateRange = filters.dateRange ?? 'all';
  const nowMs = filters.nowMs ?? Date.now();

  const filtered = alerts.filter((alert) => {
    if (status !== 'All' && alert.status !== status) {
      return false;
    }

    if (dateRange !== 'all' && alert.createdAt) {
      const createdMs = alert.createdAt.getTime();
      if (dateRange === 'today') {
        const startOfDay = new Date(nowMs);
        startOfDay.setHours(0, 0, 0, 0);
        if (createdMs < startOfDay.getTime()) return false;
      } else if (dateRange === '7d') {
        if (nowMs - createdMs > 7 * 24 * 60 * 60 * 1000) return false;
      } else if (dateRange === '30d') {
        if (nowMs - createdMs > 30 * 24 * 60 * 60 * 1000) return false;
      }
    }

    if (q) {
      const haystack = [
        alert.alertId,
        alert.userName,
        alert.userPhone,
        alert.alertType,
        alert.status,
        alert.message ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    const tA = a.createdAt ? a.createdAt.getTime() : 0;
    const tB = b.createdAt ? b.createdAt.getTime() : 0;
    return tB - tA;
  });
}

export function formatTimestamp(date: Date | null | undefined): string {
  if (!date) return 'Pending...';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^0-9+]/g, '');
  return `tel:${cleaned || '112'}`;
}
