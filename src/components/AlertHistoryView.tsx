import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  History,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import type { AlertStatus, SosAlert } from '../types/safety';
import {
  ALLOWED_ALERT_STATUSES,
  filterAndSortAlerts,
  formatTimestamp,
  type DateRangeFilter,
} from '../utils/validation';
import { LeafletMap } from './LeafletMap';

const PAGE_SIZE = 8;

export function AlertHistoryView({
  alerts,
  onResolveAlert,
  onCancelAlert,
}: {
  alerts: SosAlert[];
  onResolveAlert: (alert: SosAlert) => Promise<void>;
  onCancelAlert: (alert: SosAlert) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AlertStatus | 'All'>('All');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [page, setPage] = useState(1);
  const [selectedAlert, setSelectedAlert] = useState<SosAlert | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      filterAndSortAlerts(alerts, {
        query,
        status: statusFilter,
        dateRange,
      }),
    [alerts, query, statusFilter, dateRange],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  async function handleStatusAction(
    alert: SosAlert,
    action: 'resolve' | 'cancel',
  ) {
    setUpdatingId(alert.alertId);
    try {
      if (action === 'resolve') {
        await onResolveAlert(alert);
      } else {
        await onCancelAlert(alert);
      }
      if (selectedAlert?.alertId === alert.alertId) {
        setSelectedAlert({
          ...alert,
          status: action === 'resolve' ? 'Resolved' : 'Cancelled',
          resolvedAt: action === 'resolve' ? new Date() : null,
        });
      }
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Alert History
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Review your recorded SOS alerts, inspect GPS locations, and mark active alerts as resolved.
        </p>
      </div>

      {/* Filters */}
      <div className="grid sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by alert ID, type, or message..."
            aria-label="Search alert history"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            aria-label="Filter by alert status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as AlertStatus | 'All');
              setPage(1);
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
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
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as DateRangeFilter);
              setPage(1);
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
          >
            <option value="all">All dates</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <History className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            No SOS alerts recorded
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            When you trigger an emergency SOS alert, its complete record will be stored here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No alerts match the selected filters.
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Alert ID &amp; Type</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {paginated.map((alert) => {
                  const canResolve =
                    alert.status === 'Active' || alert.status === 'Acknowledged';
                  return (
                    <tr
                      key={alert.alertId}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {alert.alertType}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {alert.alertId}
                        </p>
                        {alert.message && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-1 max-w-xs">
                            {alert.message}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatTimestamp(alert.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {alert.latitude != null && alert.longitude != null ? (
                          <div className="space-y-0.5">
                            <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                              {alert.latitude.toFixed(4)},{' '}
                              {alert.longitude.toFixed(4)}
                            </p>
                            {alert.mapUrl && (
                              <a
                                href={alert.mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline font-medium"
                              >
                                <ExternalLink className="w-3 h-3" />
                                Open Map
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Unavailable</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            alert.status === 'Active'
                              ? 'text-red-600 dark:text-red-400'
                              : alert.status === 'Acknowledged'
                                ? 'text-amber-600 dark:text-amber-400'
                                : alert.status === 'Resolved'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {alert.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedAlert(alert)}
                            aria-label={`View details for ${alert.alertId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Details
                          </button>
                          {canResolve && (
                            <button
                              type="button"
                              onClick={() => handleStatusAction(alert, 'resolve')}
                              disabled={updatingId === alert.alertId}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold"
                            >
                              {updatingId === alert.alertId ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="tabular-nums">
                Page {safePage} of {totalPages} · {filtered.length} alerts
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Alert Details Modal */}
      {selectedAlert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
        >
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="alert-detail-title"
                  className="text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  SOS Alert Details
                </h2>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedAlert.alertId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                aria-label="Close alert details"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Type</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedAlert.alertType}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {selectedAlert.status}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Created</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {formatTimestamp(selectedAlert.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Resolved</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {selectedAlert.resolvedAt
                    ? formatTimestamp(selectedAlert.resolvedAt)
                    : 'Not resolved'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500 dark:text-slate-400">Message</dt>
                <dd className="text-slate-800 dark:text-slate-200 mt-0.5">
                  {selectedAlert.message || 'No emergency message provided.'}
                </dd>
              </div>
            </dl>

            {selectedAlert.latitude != null && selectedAlert.longitude != null && (
              <div className="space-y-2">
                <LeafletMap
                  heightClass="h-56"
                  markers={[
                    {
                      id: selectedAlert.alertId,
                      latitude: selectedAlert.latitude,
                      longitude: selectedAlert.longitude,
                      accuracy: selectedAlert.accuracy,
                      title: selectedAlert.alertType,
                      subtitle: selectedAlert.status,
                      status: selectedAlert.status,
                    },
                  ]}
                />
                {selectedAlert.mapUrl && (
                  <a
                    href={selectedAlert.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open coordinates in Google Maps
                  </a>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              {(selectedAlert.status === 'Active' ||
                selectedAlert.status === 'Acknowledged') && (
                <>
                  <button
                    type="button"
                    disabled={updatingId === selectedAlert.alertId}
                    onClick={() => handleStatusAction(selectedAlert, 'cancel')}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Cancel Alert
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === selectedAlert.alertId}
                    onClick={() => handleStatusAction(selectedAlert, 'resolve')}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Mark as Resolved
                  </button>
                </>
              )}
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
    </div>
  );
}
