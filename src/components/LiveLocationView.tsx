import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import type { LocationSnapshot } from '../types/safety';
import { formatTimestamp } from '../utils/validation';
import { LeafletMap } from './LeafletMap';

export function LiveLocationView({
  locationSnapshot,
  loading,
  error,
  onRequestLocation,
}: {
  locationSnapshot: LocationSnapshot | null;
  loading: boolean;
  error: string | null;
  onRequestLocation: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Live Location
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Request your current GPS coordinates using browser Geolocation and view your position on the map.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestLocation}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {locationSnapshot ? 'Refresh Location' : 'Get Current Location'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 flex items-start gap-3 text-sm text-red-800 dark:text-red-200"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <div>
            <p className="font-semibold">Location Access Unavailable</p>
            <p className="text-xs mt-1 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* Telemetry Readout */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Latitude</p>
          <p className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {locationSnapshot ? locationSnapshot.latitude.toFixed(6) : '—'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Longitude</p>
          <p className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {locationSnapshot ? locationSnapshot.longitude.toFixed(6) : '—'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
          <p className="text-base sm:text-lg font-mono font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {locationSnapshot
              ? `±${Math.round(locationSnapshot.accuracy)} m`
              : '—'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Last Updated
          </p>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
            {locationSnapshot
              ? formatTimestamp(new Date(locationSnapshot.timestamp))
              : 'Not requested'}
          </p>
        </div>
      </div>

      {/* Map Viewport */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-red-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Interactive OpenStreetMap View
            </h2>
          </div>

          {locationSnapshot && (
            <a
              href={locationSnapshot.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open in Google Maps
            </a>
          )}
        </div>

        {locationSnapshot ? (
          <LeafletMap
            heightClass="h-96"
            markers={[
              {
                id: 'live-user-pos',
                latitude: locationSnapshot.latitude,
                longitude: locationSnapshot.longitude,
                accuracy: locationSnapshot.accuracy,
                title: 'Your Current Location',
                subtitle: `Accuracy ±${Math.round(locationSnapshot.accuracy)}m`,
                status: 'Live',
              },
            ]}
          />
        ) : (
          <div className="h-80 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center p-6 text-center">
            <MapPin className="w-10 h-10 text-slate-400 mb-3" />
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Location permission required
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
              Click &ldquo;Get Current Location&rdquo; above to allow your browser to share GPS coordinates. We never generate or display fake coordinates.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
