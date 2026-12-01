import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Eye,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  adminToggleUserActive,
  subscribeToAllAlerts,
  subscribeToAllUsers,
  updateAlertStatus,
} from '../services/safetyService';
import type { AlertStatus, SosAlert, UserProfile } from '../types/safety';
import {
  ALLOWED_ALERT_STATUSES,
  filterAndSortAlerts,
  formatTimestamp,
  type DateRangeFilter,
} from '../utils/validation';
import { LeafletMap } from './LeafletMap';

export function AdminDashboardView({
  currentUid,
  isAdmin,
  onToast,
}: {
  currentUid: string;
  isAdmin: boolean;
  onToast: (t: {
    title: string;
    description?: string;
    variant: 'success' | 'error' | 'info';
  }) => void;
}) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [activeTab, setActiveTab] = useState<'alerts' | 'users'>('alerts');
  const [userSearch, setUserSearch] = useState('');
  const [alertSearch, setAlertSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AlertStatus | 'All'>('All');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [selectedAlert, setSelectedAlert] = useState<SosAlert | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    const unsubUsers = subscribeToAllUsers(
      (list) => setUsers(list),
      () => setAccessError('Admin read access requires a verified administrator account.'),
    );
    const unsubAlerts = subscribeToAllAlerts(
      (list) => setAlerts(list),
      () => setAccessError('Admin alert read access denied by security rules.'),
    );
    return () => {
      unsubUsers();
      unsubAlerts();
    };
  }, [isAdmin]);

  const filteredAlerts = useMemo(
    () =>
      filterAndSortAlerts(alerts, {
        query: alertSearch,
        status: statusFilter,
        dateRange,
      }),
    [alerts, alertSearch, statusFilter, dateRange],
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q),
    );
  }, [users, userSearch]);

  const mapMarkers = useMemo(
    () =>
      alerts
        .filter((a) => a.latitude != null && a.longitude != null)
        .map((a) => ({
          id: a.alertId,
          latitude: a.latitude as number,
          longitude: a.longitude as number,
          title: `${a.userName} · ${a.alertType}`,
          subtitle: `${a.status} · ${formatTimestamp(a.createdAt)}`,
          status: a.status,
        })),
    [alerts],
  );

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-lg mx-auto">
        <AlertTriangle className="w-10 h-10 text-red-600 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Administrator Access Required
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          Your account is not authorized as a system administrator. Admin access is enforced on the server and in Firestore Security Rules.
        </p>
      </div>
    );
  }

  const activeCount = alerts.filter(
    (a) => a.status === 'Active' || a.status === 'Acknowledged',
  ).length;
  const resolvedCount = alerts.filter((a) => a.status === 'Resolved').length;

  async function handleAlertStatusChange(alert: SosAlert, status: AlertStatus) {
    try {
      await updateAlertStatus({
        alert,
        nextStatus: status,
        actorUid: currentUid,
      });
      onToast({
        title: 'Alert status updated',
        description: `${alert.alertId} marked as ${status}.`,
        variant: 'success',
      });
    } catch (err) {
      onToast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update alert.',
        variant: 'error',
      });
    }
  }

  async function handleToggleUser(u: UserProfile) {
    if (u.uid === currentUid) {
      onToast({
        title: 'Action blocked',
        description: 'You cannot suspend your own administrator account.',
        variant: 'error',
      });
      return;
    }
    try {
      await adminToggleUserActive(u);
      onToast({
        title: u.isActive ? 'User suspended' : 'User reactivated',
        description: `${u.fullName} is now ${u.isActive ? 'suspended' : 'active'}.`,
        variant: 'success',
      });
    } catch (err) {
      onToast({
        title: 'Account update failed',
        description: err instanceof Error ? err.message : 'Unable to update account.',
        variant: 'error',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Server-Verified Admin Console</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
            Admin Dashboard
          </h1>
        </div>

        <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'alerts'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            All Alerts ({alerts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'users'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Users ({users.length})
          </button>
        </div>
      </div>

      {accessError && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200">
          {accessError}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Registered Users
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1 tabular-nums">
            {users.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total SOS Alerts
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1 tabular-nums">
            {alerts.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active Alerts
          </p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Resolved Alerts
          </p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {resolvedCount}
          </p>
        </div>
      </div>

      {/* Alert Locations Map */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            All Alert Locations Map
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {mapMarkers.length} geolocated alerts
          </span>
        </div>
        <LeafletMap
          heightClass="h-72"
          markers={mapMarkers}
          ariaLabel="Map of all user SOS alert locations"
        />
      </section>

      {activeTab === 'alerts' && (
        <section className="space-y-4">
          <div className="grid sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={alertSearch}
                onChange={(e) => setAlertSearch(e.target.value)}
                placeholder="Search alerts by user, ID, or message..."
                aria-label="Search all SOS alerts"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                aria-label="Admin filter alerts by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as AlertStatus | 'All')
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="All">All statuses</option>
                {ALLOWED_ALERT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <select
                aria-label="Admin filter alerts by date"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="all">All dates</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">User &amp; Alert</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4">Location</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredAlerts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-xs text-slate-500"
                      >
                        No alerts found.
                      </td>
                    </tr>
                  ) : (
                    filteredAlerts.map((alert) => (
                      <tr key={alert.alertId}>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {alert.userName} · {alert.alertType}
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {alert.alertId}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {formatTimestamp(alert.createdAt)}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {alert.mapUrl ? (
                            <a
                              href={alert.mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline font-medium"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Map
                            </a>
                          ) : (
                            <span className="text-slate-400">Unavailable</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Change status for ${alert.alertId}`}
                            value={alert.status}
                            onChange={(e) =>
                              void handleAlertStatusChange(
                                alert,
                                e.target.value as AlertStatus,
                              )
                            }
                            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                          >
                            {ALLOWED_ALERT_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedAlert(alert)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'users' && (
        <section className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name, email, or phone..."
              aria-label="Search registered users"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Role &amp; State</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {u.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {u.email}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        {u.phone || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="capitalize font-semibold">
                          {u.role}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span
                          className={
                            u.isActive
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'text-red-600 dark:text-red-400 font-semibold'
                          }
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                          >
                            Details
                          </button>
                          {u.uid !== currentUid && (
                            <button
                              type="button"
                              onClick={() => void handleToggleUser(u)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                                u.isActive
                                  ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900'
                                  : 'bg-emerald-600 text-white'
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  Suspend
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Activate
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Admin Alert Details Modal */}
      {selectedAlert && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Alert Inspection
              </h2>
              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                aria-label="Close alert inspection"
                className="p-1.5 rounded-lg text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl">
              <div>
                <dt className="text-slate-500">User</dt>
                <dd className="font-semibold mt-0.5">{selectedAlert.userName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-mono mt-0.5">
                  {selectedAlert.userPhone || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Type</dt>
                <dd className="font-semibold mt-0.5">{selectedAlert.alertType}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Status</dt>
                <dd className="font-semibold mt-0.5">{selectedAlert.status}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Message</dt>
                <dd className="mt-0.5">
                  {selectedAlert.message || 'No message'}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin User Details Modal */}
      {selectedUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                User Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close user details"
                className="p-1.5 rounded-lg text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <dl className="space-y-2.5 text-xs">
              <div>
                <dt className="text-slate-500">Full Name</dt>
                <dd className="font-semibold text-sm">{selectedUser.fullName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium">{selectedUser.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-mono">{selectedUser.phone || 'Not set'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">UID</dt>
                <dd className="font-mono text-slate-500 break-all">
                  {selectedUser.uid}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Joined</dt>
                <dd>{formatTimestamp(selectedUser.createdAt)}</dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
