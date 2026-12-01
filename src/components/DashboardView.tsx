import {
  AlertCircle,
  Bell,
  Clock,
  ExternalLink,
  MapPin,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type {
  AlertType,
  DashboardStats,
  EmergencyContact,
  LocationSnapshot,
  NavSection,
  NotificationItem,
  SosAlert,
  UserProfile,
} from '../types/safety';
import {
  ALLOWED_ALERT_TYPES,
  buildTelHref,
  formatTimestamp,
} from '../utils/validation';

export function DashboardView({
  profile,
  stats,
  alerts,
  contacts,
  notifications,
  locationSnapshot,
  selectedAlertType,
  onChangeAlertType,
  sosMessage,
  onChangeSosMessage,
  cooldownRemaining,
  onRequestSos,
  onNavigate,
  onRequestLocation,
  locationLoading,
}: {
  profile: UserProfile | null;
  stats: DashboardStats;
  alerts: SosAlert[];
  contacts: EmergencyContact[];
  notifications: NotificationItem[];
  locationSnapshot: LocationSnapshot | null;
  selectedAlertType: AlertType;
  onChangeAlertType: (t: AlertType) => void;
  sosMessage: string;
  onChangeSosMessage: (m: string) => void;
  cooldownRemaining: number;
  onRequestSos: () => void;
  onNavigate: (section: NavSection) => void;
  onRequestLocation: () => void;
  locationLoading: boolean;
}) {
  const recentAlerts = alerts.slice(0, 4);
  const topContacts = contacts.slice(0, 4);
  const recentNotifications = notifications.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Welcome & Emergency Notice Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Welcome back, {profile?.fullName || 'User'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Monitor your safety readiness, manage trusted contacts, and record emergency alerts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="tel:112"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <PhoneCall className="w-4 h-4" />
            Quick Call 112
          </a>
          <button
            type="button"
            onClick={() => onNavigate('contacts')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            Manage Contacts
          </button>
        </div>
      </div>

      {/* Prototype Safety Limitation Notice */}
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <strong>Safety Notice:</strong> Triggering SOS logs your alert and GPS coordinates in Firestore. It does not automatically dispatch emergency services or SMS messages. In a real emergency, dial <strong>112</strong> directly.
          </p>
        </div>
      </div>

      {/* 4 Real-Data KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total SOS Alerts
          </p>
          <p
            data-testid="stat-total-alerts"
            className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mt-2 tabular-nums"
          >
            {stats.totalAlerts}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Alerts
          </p>
          <p
            data-testid="stat-active-alerts"
            className="text-2xl sm:text-3xl font-bold text-red-600 dark:text-red-400 mt-2 tabular-nums"
          >
            {stats.activeAlerts}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Resolved Alerts
          </p>
          <p
            data-testid="stat-resolved-alerts"
            className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums"
          >
            {stats.resolvedAlerts}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Emergency Contacts
          </p>
          <p
            data-testid="stat-total-contacts"
            className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mt-2 tabular-nums"
          >
            {stats.totalContacts}
          </p>
        </div>
      </div>

      {/* Prominent Central Emergency SOS Section */}
      <section
        aria-label="Emergency SOS Trigger"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8"
      >
        <div className="max-w-3xl mx-auto grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 flex flex-col items-center justify-center text-center">
            <button
              type="button"
              onClick={onRequestSos}
              disabled={cooldownRemaining > 0}
              aria-label="Trigger Emergency SOS Alert"
              className="w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-red-600 hover:bg-red-700 active:scale-[0.98] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white shadow-lg ring-8 ring-red-100 dark:ring-red-950/60 transition-all flex flex-col items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-900 dark:focus-visible:ring-white cursor-pointer disabled:cursor-not-allowed"
            >
              <ShieldAlert className="w-10 h-10" />
              <span className="text-2xl font-extrabold tracking-wider">SOS</span>
              <span className="text-xs font-medium text-red-100">
                {cooldownRemaining > 0
                  ? `Wait ${cooldownRemaining}s`
                  : 'Tap to Trigger'}
              </span>
            </button>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Emergency SOS Alert
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Optionally choose an incident category and note before pressing SOS. A confirmation dialog will appear before recording.
              </p>
            </div>

            <div>
              <label
                htmlFor="dash-alert-type"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Alert type
              </label>
              <select
                id="dash-alert-type"
                value={selectedAlertType}
                onChange={(e) => onChangeAlertType(e.target.value as AlertType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                {ALLOWED_ALERT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dash-sos-message"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Optional emergency message
              </label>
              <textarea
                id="dash-sos-message"
                rows={2}
                maxLength={500}
                value={sosMessage}
                onChange={(e) => onChangeSosMessage(e.target.value)}
                placeholder="Describe your situation or nearby landmark (optional)..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Secondary Panels Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Location Status + Recent Alerts */}
        <div className="lg:col-span-7 space-y-6">
          {/* Current Location Status */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Current Location Status
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('location')}
                className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Open Live Map
              </button>
            </div>

            {locationSnapshot ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {locationSnapshot.latitude.toFixed(5)},{' '}
                    {locationSnapshot.longitude.toFixed(5)} · ±
                    {Math.round(locationSnapshot.accuracy)}m
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Updated{' '}
                    {formatTimestamp(new Date(locationSnapshot.timestamp))}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={locationSnapshot.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Google Maps
                  </a>
                  <button
                    type="button"
                    onClick={onRequestLocation}
                    disabled={locationLoading}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-60"
                  >
                    {locationLoading ? 'Updating...' : 'Refresh'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Browser GPS location has not been requested yet this session.
                </p>
                <button
                  type="button"
                  onClick={onRequestLocation}
                  disabled={locationLoading}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {locationLoading ? 'Requesting GPS...' : 'Share Current Location'}
                </button>
              </div>
            )}
          </div>

          {/* Recent SOS Alerts */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Recent SOS Alerts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
              >
                View All History
              </button>
            </div>

            {recentAlerts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                No SOS alerts recorded yet. Triggered alerts will appear here immediately.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentAlerts.map((alert) => (
                  <div
                    key={alert.alertId}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {alert.alertType}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {formatTimestamp(alert.createdAt)} ·{' '}
                        <span
                          className={
                            alert.status === 'Active'
                              ? 'text-red-600 dark:text-red-400 font-semibold'
                              : alert.status === 'Resolved'
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-amber-600 dark:text-amber-400 font-semibold'
                          }
                        >
                          {alert.status}
                        </span>
                      </p>
                    </div>
                    {alert.mapUrl ? (
                      <a
                        href={alert.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-slate-700 dark:text-slate-300 hover:underline whitespace-nowrap shrink-0"
                      >
                        View Map
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400 shrink-0">
                        No GPS
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Contacts + Notifications + Safety Tips */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Access Emergency Contacts */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Emergency Contacts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('contacts')}
                className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Manage
              </button>
            </div>

            {topContacts.length === 0 ? (
              <div className="text-center py-4 space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No trusted emergency contacts saved yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('contacts')}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
                >
                  Add First Contact
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {topContacts.map((contact) => (
                  <div
                    key={contact.contactId}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {contact.name}
                        {contact.isPrimary && (
                          <span className="ml-2 text-xs font-medium text-red-600 dark:text-red-400">
                            · Primary
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {contact.relationship} · {contact.phone}
                      </p>
                    </div>
                    <a
                      href={buildTelHref(contact.phone)}
                      aria-label={`Call ${contact.name}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 shrink-0"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      Call
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notifications Summary */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap"
              >
                View All
              </button>
            </div>
            {recentNotifications.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                No notifications yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recentNotifications.map((item) => (
                  <div
                    key={item.notificationId}
                    className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2 last:border-none last:pb-0"
                  >
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                      {!item.isRead && (
                        <span className="ml-1.5 text-red-600 dark:text-red-400">
                          · Unread
                        </span>
                      )}
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Safety Tips Quick Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Safety Tips &amp; Preparedness</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Review travel, women’s safety, road, and emergency preparedness checklists.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tips')}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Read Tips
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
