import { AlertCircle, PhoneCall, ShieldAlert } from 'lucide-react';
import type { AlertType, EmergencyContact } from '../types/safety';
import { ALLOWED_ALERT_TYPES, buildTelHref } from '../utils/validation';

export function EmergencySosView({
  selectedAlertType,
  onChangeAlertType,
  sosMessage,
  onChangeSosMessage,
  cooldownRemaining,
  onRequestSos,
  primaryContact,
}: {
  selectedAlertType: AlertType;
  onChangeAlertType: (t: AlertType) => void;
  sosMessage: string;
  onChangeSosMessage: (m: string) => void;
  cooldownRemaining: number;
  onRequestSos: () => void;
  primaryContact: EmergencyContact | undefined;
}) {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Emergency SOS Trigger
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Press the SOS button below to record an emergency alert with your live GPS coordinates.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 flex flex-col items-center text-center space-y-6">
        <button
          type="button"
          onClick={onRequestSos}
          disabled={cooldownRemaining > 0}
          aria-label="Trigger Emergency SOS Alert"
          className="w-52 h-52 sm:w-56 sm:h-56 rounded-full bg-red-600 hover:bg-red-700 active:scale-[0.98] disabled:bg-slate-400 dark:disabled:bg-slate-700 text-white shadow-xl ring-8 ring-red-100 dark:ring-red-950/60 transition-all flex flex-col items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-900 dark:focus-visible:ring-white cursor-pointer disabled:cursor-not-allowed"
        >
          <ShieldAlert className="w-12 h-12" />
          <span className="text-3xl font-extrabold tracking-widest">SOS</span>
          <span className="text-xs font-medium text-red-100">
            {cooldownRemaining > 0
              ? `Cooldown: ${cooldownRemaining}s`
              : 'Press for Emergency Alert'}
          </span>
        </button>

        <div className="w-full max-w-md space-y-4 text-left">
          <div>
            <label
              htmlFor="sos-page-type"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Alert category
            </label>
            <select
              id="sos-page-type"
              value={selectedAlertType}
              onChange={(e) => onChangeAlertType(e.target.value as AlertType)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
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
              htmlFor="sos-page-msg"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Emergency note (optional)
            </label>
            <textarea
              id="sos-page-msg"
              rows={3}
              maxLength={500}
              value={sosMessage}
              onChange={(e) => onChangeSosMessage(e.target.value)}
              placeholder="Include landmarks, medical info, or vehicle details..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600 resize-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href="tel:112"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
          >
            <PhoneCall className="w-4 h-4" />
            Call Emergency 112 (India)
          </a>
          {primaryContact && (
            <a
              href={buildTelHref(primaryContact.phone)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <PhoneCall className="w-4 h-4" />
              Call Primary: {primaryContact.name}
            </a>
          )}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          This SOS workflow records your emergency event and location in Firestore. No automatic SMS or police/ambulance dispatch is triggered. Always place a direct voice call to <strong>112</strong> during an active emergency.
        </p>
      </div>
    </div>
  );
}
