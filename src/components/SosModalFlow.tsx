import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  PhoneCall,
  X,
} from 'lucide-react';
import type { AlertType, SosAlert } from '../types/safety';
import { formatTimestamp } from '../utils/validation';

export type SosFlowState =
  | { step: 'idle' }
  | {
      step: 'confirm';
      alertType: AlertType;
      message: string;
    }
  | {
      step: 'submitting';
      statusText: string;
    }
  | {
      step: 'result';
      alert: SosAlert;
      locationStatus: 'captured' | 'unavailable';
      serverNote: string;
    };

export function SosModalFlow({
  state,
  onCancel,
  onConfirm,
  onClose,
}: {
  state: SosFlowState;
  onCancel: () => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  if (state.step === 'idle') return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl">
        {state.step === 'confirm' && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h2
                    id="sos-dialog-title"
                    className="text-lg font-bold text-slate-900 dark:text-slate-100"
                  >
                    Confirm Emergency SOS
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Alert type: {state.alertType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close SOS confirmation dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Are you sure you want to trigger an emergency SOS alert?
            </p>

            {state.message.trim() && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold block mb-1">Emergency message:</span>
                {state.message.trim()}
              </div>
            )}

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Confirming will request your browser GPS coordinates (or record without location if unavailable) and save this SOS alert in Firestore. This prototype does not automatically notify police or send SMS alerts—call 112 directly if you require immediate emergency dispatch.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
              >
                Confirm SOS
              </button>
            </div>
          </div>
        )}

        {state.step === 'submitting' && (
          <div className="py-10 text-center space-y-4">
            <Loader2 className="w-10 h-10 text-red-600 animate-spin mx-auto" />
            <div>
              <h2
                id="sos-dialog-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                Recording SOS Alert
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {state.statusText}
              </p>
            </div>
          </div>
        )}

        {state.step === 'result' && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h2
                    id="sos-dialog-title"
                    className="text-lg font-bold text-slate-900 dark:text-slate-100"
                  >
                    Alert Successfully Recorded
                  </h2>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {state.alert.alertId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close SOS confirmation screen"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Location status</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-red-600" />
                  {state.locationStatus === 'captured'
                    ? 'Location captured'
                    : 'Location unavailable'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Alert time</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {formatTimestamp(state.alert.createdAt)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500 dark:text-slate-400">Coordinates</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                  {state.alert.latitude != null && state.alert.longitude != null
                    ? `${state.alert.latitude.toFixed(6)}, ${state.alert.longitude.toFixed(6)}${state.alert.accuracy != null ? ` (±${Math.round(state.alert.accuracy)}m)` : ''}`
                    : 'Not captured (GPS permission denied or unavailable)'}
                </dd>
              </div>
            </dl>

            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              {state.serverNote}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="tel:112"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
              >
                <PhoneCall className="w-4 h-4" />
                Call Emergency 112
              </a>
              {state.alert.mapUrl && (
                <a
                  href={state.alert.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Location in Map
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="ml-auto px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
