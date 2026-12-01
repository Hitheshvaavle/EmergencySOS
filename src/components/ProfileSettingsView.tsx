import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Moon, Save, Shield, Sun } from 'lucide-react';
import type { AlertType, AppSettings, UserProfile } from '../types/safety';
import {
  ALLOWED_ALERT_TYPES,
  EMAIL_REGEX,
  validateProfileForm,
} from '../utils/validation';

export function ProfileSettingsView({
  profile,
  settings,
  emailVerified,
  onSaveProfile,
  onSaveSettings,
  onRequestEmailChange,
  onToggleTheme,
}: {
  profile: UserProfile | null;
  settings: AppSettings | null;
  emailVerified: boolean;
  onSaveProfile: (updates: {
    fullName: string;
    phone: string;
    photoURL?: string | null;
    preferences: {
      shareLocationByDefault: boolean;
      sosCooldownSeconds: number;
      defaultAlertType: AlertType;
    };
  }) => Promise<void>;
  onSaveSettings: (
    next: Omit<AppSettings, 'uid' | 'updatedAt'>,
  ) => Promise<void>;
  onRequestEmailChange: (newEmail: string) => Promise<void>;
  onToggleTheme: (theme: 'light' | 'dark') => Promise<void>;
}) {
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL ?? '');
  const [defaultAlertType, setDefaultAlertType] = useState<AlertType>(
    profile?.preferences?.defaultAlertType ?? 'SOS Emergency',
  );
  const [shareLocationByDefault, setShareLocationByDefault] = useState(
    settings?.shareLocationByDefault ??
      profile?.preferences?.shareLocationByDefault ??
      true,
  );
  const [sosCooldownSeconds, setSosCooldownSeconds] = useState(
    settings?.sosCooldownSeconds ??
      profile?.preferences?.sosCooldownSeconds ??
      30,
  );
  const [notifyOnSos, setNotifyOnSos] = useState(settings?.notifyOnSos ?? true);
  const [notifyOnContactChange, setNotifyOnContactChange] = useState(
    settings?.notifyOnContactChange ?? true,
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(
    settings?.theme ?? 'light',
  );

  const [newEmail, setNewEmail] = useState(profile?.email ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setPhone(profile.phone);
      setPhotoURL(profile.photoURL ?? '');
      setNewEmail(profile.email);
      if (profile.preferences) {
        setDefaultAlertType(profile.preferences.defaultAlertType);
      }
    }
  }, [profile]);

  useEffect(() => {
    if (settings) {
      setTheme(settings.theme);
      setNotifyOnSos(settings.notifyOnSos);
      setNotifyOnContactChange(settings.notifyOnContactChange);
      setShareLocationByDefault(settings.shareLocationByDefault);
      setSosCooldownSeconds(settings.sosCooldownSeconds);
    }
  }, [settings]);

  async function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateProfileForm({ fullName, phone, photoURL });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSavingProfile(true);
    try {
      await onSaveProfile({
        fullName,
        phone,
        photoURL: photoURL.trim() || null,
        preferences: {
          shareLocationByDefault,
          sosCooldownSeconds,
          defaultAlertType,
        },
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSettingsSubmit(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings({
        theme,
        notifyOnSos,
        notifyOnContactChange,
        shareLocationByDefault,
        sosCooldownSeconds,
      });
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setEmailError(null);
    if (!EMAIL_REGEX.test(newEmail.trim())) {
      setEmailError('Enter a valid email address.');
      return;
    }
    if (newEmail.trim().toLowerCase() === (profile?.email ?? '').toLowerCase()) {
      setEmailError('New email must be different from your current email.');
      return;
    }
    setSavingEmail(true);
    try {
      await onRequestEmailChange(newEmail);
    } catch (err) {
      setEmailError(
        err instanceof Error ? err.message : 'Unable to send email update link.',
      );
    } finally {
      setSavingEmail(false);
    }
  }

  async function handleThemeSwitch(next: 'light' | 'dark') {
    setTheme(next);
    await onToggleTheme(next);
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage your identity details, safety preferences, notifications, and application theme.
        </p>
      </div>

      {/* Profile Overview & Edit Form */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          {photoURL ? (
            <img
              src={photoURL}
              alt={fullName || 'Profile'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xl font-bold flex items-center justify-center">
              {(fullName?.[0] || 'U').toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {profile?.fullName || 'Safety User'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {profile?.email} ·{' '}
              <span className="capitalize">{profile?.role || 'user'}</span> ·{' '}
              {emailVerified ? 'Email verified' : 'Email unverified'}
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prof-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
              {errors.fullName && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prof-phone"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Phone number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
              {errors.phone && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prof-photo"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Profile picture URL (optional)
              </label>
              <input
                id="prof-photo"
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
              {errors.photoURL && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  {errors.photoURL}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="prof-alert-type"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Default SOS alert type
              </label>
              <select
                id="prof-alert-type"
                value={defaultAlertType}
                onChange={(e) =>
                  setDefaultAlertType(e.target.value as AlertType)
                }
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                {ALLOWED_ALERT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile || profile?.isActive === false}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {savingProfile ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* Account Email Update */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Account Email Address
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Firebase requires email verification before replacing your primary sign-in email address.
        </p>

        <form
          onSubmit={handleEmailSubmit}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="email"
            aria-label="New email address"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
          />
          <button
            type="submit"
            disabled={savingEmail}
            className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {savingEmail ? 'Sending...' : 'Send Verification Link'}
          </button>
        </form>
        {emailError && (
          <p className="text-xs text-red-600 dark:text-red-400">{emailError}</p>
        )}
      </section>

      {/* Appearance, Notification & Location Preferences */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Appearance Theme
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Switch between clean daylight contrast and low-glare dark mode.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => void handleThemeSwitch('light')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => void handleThemeSwitch('dark')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                theme === 'dark'
                  ? 'bg-slate-900 text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>

        <form onSubmit={handleSettingsSubmit} className="space-y-4">
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 block">
                  Share GPS coordinates on SOS by default
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Request browser location whenever SOS is confirmed.
                </span>
              </div>
              <input
                type="checkbox"
                checked={shareLocationByDefault}
                onChange={(e) => setShareLocationByDefault(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 block">
                  SOS in-app notifications
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Log notification records when SOS alerts are triggered or resolved.
                </span>
              </div>
              <input
                type="checkbox"
                checked={notifyOnSos}
                onChange={(e) => setNotifyOnSos(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 block">
                  Contact change notifications
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Log notification records when emergency contacts are added or removed.
                </span>
              </div>
              <input
                type="checkbox"
                checked={notifyOnContactChange}
                onChange={(e) => setNotifyOnContactChange(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-600"
              />
            </label>
          </div>

          <div className="pt-2">
            <label
              htmlFor="cooldown-select"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Duplicate SOS cooldown interval
            </label>
            <select
              id="cooldown-select"
              value={sosCooldownSeconds}
              onChange={(e) => setSosCooldownSeconds(Number(e.target.value))}
              className="w-full sm:w-64 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value={15}>15 seconds</option>
              <option value={30}>30 seconds (Recommended)</option>
              <option value={60}>60 seconds</option>
              <option value={120}>120 seconds</option>
            </select>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
