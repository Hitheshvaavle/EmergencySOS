import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth } from './firebase';
import {
  ensureUserProfile,
  logoutUser,
  markAllNotificationsRead,
  markNotificationRead,
  deleteNotificationItem,
  removeEmergencyContact,
  requestEmailUpdate,
  saveAppSettings,
  saveEmergencyContact,
  subscribeToAppSettings,
  subscribeToContacts,
  subscribeToNotifications,
  subscribeToUserAlerts,
  subscribeToUserProfile,
  triggerSosAlert,
  updateAlertStatus,
  updateUserProfile,
  verifyServerAdmin,
} from './services/safetyService';
import type {
  AlertType,
  AppSettings,
  EmergencyContact,
  LocationSnapshot,
  NavSection,
  NotificationItem,
  SosAlert,
  UserProfile,
} from './types/safety';
import {
  buildGoogleMapsUrl,
  checkSosCooldown,
  computeDashboardStats,
} from './utils/validation';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer, type ToastMessage } from './components/ToastContainer';
import { AuthView } from './components/AuthView';
import { AppShell } from './components/AppShell';
import { SosModalFlow, type SosFlowState } from './components/SosModalFlow';
import { DashboardView } from './components/DashboardView';
import { EmergencySosView } from './components/EmergencySosView';
import { ContactsView } from './components/ContactsView';
import { AlertHistoryView } from './components/AlertHistoryView';
import { LiveLocationView } from './components/LiveLocationView';
import { SafetyTipsView } from './components/SafetyTipsView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { AdminDashboardView } from './components/AdminDashboardView';

function applyDocumentTheme(theme: 'light' | 'dark') {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('sos-theme', theme);
  }
}

function captureBrowserPosition(): Promise<LocationSnapshot> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        resolve({
          latitude: lat,
          longitude: lng,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp || Date.now(),
          mapUrl: buildGoogleMapsUrl(lat, lng),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              'Location permission was denied. Enable location access in your browser site settings to view coordinates.',
            ),
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new Error(
              'Location information is currently unavailable from your device.',
            ),
          );
        } else if (err.code === err.TIMEOUT) {
          reject(
            new Error(
              'Location request timed out. Move to an area with clearer signal and retry.',
            ),
          );
        } else {
          reject(new Error('Unable to retrieve current location.'));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 0,
      },
    );
  });
}

function SafetyAppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isServerAdmin, setIsServerAdmin] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // SOS state
  const [selectedAlertType, setSelectedAlertType] =
    useState<AlertType>('SOS Emergency');
  const [sosMessage, setSosMessage] = useState('');
  const [sosFlow, setSosFlow] = useState<SosFlowState>({ step: 'idle' });
  const [lastSosMs, setLastSosMs] = useState<number | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  // Live location state
  const [locationSnapshot, setLocationSnapshot] =
    useState<LocationSnapshot | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initialize theme from localStorage on first mount
  useEffect(() => {
    const saved =
      typeof localStorage !== 'undefined' &&
      localStorage.getItem('sos-theme') === 'dark'
        ? 'dark'
        : 'light';
    applyDocumentTheme(saved);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await ensureUserProfile(user);
          const verifiedAdmin = await verifyServerAdmin();
          setIsServerAdmin(verifiedAdmin);
        } catch {
          setIsServerAdmin(false);
        }
      } else {
        setProfile(null);
        setSettings(null);
        setContacts([]);
        setAlerts([]);
        setNotifications([]);
        setIsServerAdmin(false);
        setActiveSection('dashboard');
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Firestore real-time subscriptions (only when authenticated)
  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const unsubProfile = subscribeToUserProfile(uid, (p) => {
      setProfile(p);
      if (p?.preferences?.defaultAlertType) {
        setSelectedAlertType(p.preferences.defaultAlertType);
      }
    });
    const unsubSettings = subscribeToAppSettings(uid, (s) => {
      setSettings(s);
      if (s?.theme) {
        applyDocumentTheme(s.theme);
      }
    });
    const unsubContacts = subscribeToContacts(uid, setContacts);
    const unsubAlerts = subscribeToUserAlerts(uid, setAlerts);
    const unsubNotifs = subscribeToNotifications(uid, setNotifications);

    return () => {
      unsubProfile();
      unsubSettings();
      unsubContacts();
      unsubAlerts();
      unsubNotifs();
    };
  }, [firebaseUser]);

  const cooldownSeconds =
    settings?.sosCooldownSeconds ??
    profile?.preferences?.sosCooldownSeconds ??
    30;

  // Cooldown ticker
  useEffect(() => {
    if (!lastSosMs) {
      setCooldownRemaining(0);
      return;
    }
    const update = () => {
      const res = checkSosCooldown(lastSosMs, cooldownSeconds, Date.now());
      setCooldownRemaining(res.remainingSeconds);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [lastSosMs, cooldownSeconds]);

  const stats = useMemo(
    () => computeDashboardStats(alerts, contacts),
    [alerts, contacts],
  );

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  const isAdmin =
    isServerAdmin || profile?.role === 'admin';

  async function handleRequestLocation() {
    setLocationLoading(true);
    setLocationError(null);
    try {
      const snap = await captureBrowserPosition();
      setLocationSnapshot(snap);
      addToast({
        title: 'Location updated',
        description: `Coordinates captured (±${Math.round(snap.accuracy)}m).`,
        variant: 'success',
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to retrieve GPS location.';
      setLocationError(msg);
      addToast({
        title: 'Location unavailable',
        description: msg,
        variant: 'error',
      });
    } finally {
      setLocationLoading(false);
    }
  }

  function handleRequestSos() {
    const check = checkSosCooldown(lastSosMs, cooldownSeconds);
    if (!check.allowed) {
      addToast({
        title: 'SOS cooldown active',
        description: `Please wait ${check.remainingSeconds}s before triggering another SOS.`,
        variant: 'info',
      });
      return;
    }
    setSosFlow({
      step: 'confirm',
      alertType: selectedAlertType,
      message: sosMessage,
    });
  }

  async function handleConfirmSos() {
    if (!profile) return;
    const shareGps =
      settings?.shareLocationByDefault ??
      profile.preferences?.shareLocationByDefault ??
      true;

    setSosFlow({
      step: 'submitting',
      statusText: shareGps
        ? 'Requesting GPS location and saving SOS alert...'
        : 'Saving SOS alert to Firestore...',
    });

    let lat: number | null = null;
    let lng: number | null = null;
    let acc: number | null = null;

    if (shareGps) {
      try {
        const snap = await captureBrowserPosition();
        setLocationSnapshot(snap);
        lat = snap.latitude;
        lng = snap.longitude;
        acc = snap.accuracy;
      } catch {
        // Permission denied or GPS unavailable — proceed without coordinates
      }
    }

    try {
      const { alert, serverNote } = await triggerSosAlert({
        userProfile: profile,
        alertType: selectedAlertType,
        message: sosMessage,
        latitude: lat,
        longitude: lng,
        accuracy: acc,
        cooldownSeconds,
        notifyOnSos: settings?.notifyOnSos ?? true,
      });

      setLastSosMs(Date.now());
      setSosMessage('');
      setSosFlow({
        step: 'result',
        alert,
        locationStatus: lat != null ? 'captured' : 'unavailable',
        serverNote,
      });
      addToast({
        title: 'SOS alert recorded',
        description:
          lat != null
            ? 'Alert saved with GPS coordinates.'
            : 'Alert saved without GPS coordinates.',
        variant: 'success',
      });
    } catch (err) {
      setSosFlow({ step: 'idle' });
      addToast({
        title: 'Failed to record SOS',
        description:
          err instanceof Error ? err.message : 'Unable to save SOS alert.',
        variant: 'error',
      });
    }
  }

  async function handleLogout() {
    await logoutUser();
    addToast({
      title: 'Signed out',
      description: 'You have been logged out securely.',
      variant: 'info',
    });
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Loading Emergency SOS...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <>
        <AuthView onToast={addToast} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const primaryContact = contacts.find((c) => c.isPrimary) || contacts[0];

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onNavigate={setActiveSection}
        profile={profile}
        isAdmin={isAdmin}
        unreadNotifications={unreadNotifications}
        onLogout={() => void handleLogout()}
      >
        {activeSection === 'dashboard' && (
          <DashboardView
            profile={profile}
            stats={stats}
            alerts={alerts}
            contacts={contacts}
            notifications={notifications}
            locationSnapshot={locationSnapshot}
            selectedAlertType={selectedAlertType}
            onChangeAlertType={setSelectedAlertType}
            sosMessage={sosMessage}
            onChangeSosMessage={setSosMessage}
            cooldownRemaining={cooldownRemaining}
            onRequestSos={handleRequestSos}
            onNavigate={setActiveSection}
            onRequestLocation={() => void handleRequestLocation()}
            locationLoading={locationLoading}
          />
        )}

        {activeSection === 'sos' && (
          <EmergencySosView
            selectedAlertType={selectedAlertType}
            onChangeAlertType={setSelectedAlertType}
            sosMessage={sosMessage}
            onChangeSosMessage={setSosMessage}
            cooldownRemaining={cooldownRemaining}
            onRequestSos={handleRequestSos}
            primaryContact={primaryContact}
          />
        )}

        {activeSection === 'contacts' && (
          <ContactsView
            uid={firebaseUser.uid}
            contacts={contacts}
            notifyOnContactChange={settings?.notifyOnContactChange ?? true}
            onSaveContact={async (params) => {
              await saveEmergencyContact(params);
              addToast({
                title: params.existingContactId
                  ? 'Contact updated'
                  : 'Contact added',
                description: `${params.name} saved to your emergency contacts.`,
                variant: 'success',
              });
            }}
            onDeleteContact={async (params) => {
              await removeEmergencyContact(params);
              addToast({
                title: 'Contact deleted',
                description: `${params.contact.name} removed.`,
                variant: 'info',
              });
            }}
          />
        )}

        {activeSection === 'history' && (
          <AlertHistoryView
            alerts={alerts}
            onResolveAlert={async (alert) => {
              await updateAlertStatus({
                alert,
                nextStatus: 'Resolved',
                actorUid: firebaseUser.uid,
              });
              addToast({
                title: 'Alert resolved',
                description: `Alert ${alert.alertId} marked as Resolved.`,
                variant: 'success',
              });
            }}
            onCancelAlert={async (alert) => {
              await updateAlertStatus({
                alert,
                nextStatus: 'Cancelled',
                actorUid: firebaseUser.uid,
              });
              addToast({
                title: 'Alert cancelled',
                description: `Alert ${alert.alertId} marked as Cancelled.`,
                variant: 'info',
              });
            }}
          />
        )}

        {activeSection === 'location' && (
          <LiveLocationView
            locationSnapshot={locationSnapshot}
            loading={locationLoading}
            error={locationError}
            onRequestLocation={() => void handleRequestLocation()}
          />
        )}

        {activeSection === 'tips' && <SafetyTipsView />}

        {activeSection === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            onMarkRead={async (id) => {
              await markNotificationRead(id);
            }}
            onMarkAllRead={async () => {
              await markAllNotificationsRead(notifications);
              addToast({
                title: 'All caught up',
                description: 'All notifications marked as read.',
                variant: 'success',
              });
            }}
            onDelete={async (id) => {
              await deleteNotificationItem(id);
            }}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileSettingsView
            profile={profile}
            settings={settings}
            emailVerified={firebaseUser.emailVerified}
            onSaveProfile={async (updates) => {
              await updateUserProfile(firebaseUser.uid, updates);
              addToast({
                title: 'Profile saved',
                description: 'Your personal profile was updated.',
                variant: 'success',
              });
            }}
            onSaveSettings={async (next) => {
              applyDocumentTheme(next.theme);
              await saveAppSettings(firebaseUser.uid, next);
              addToast({
                title: 'Settings saved',
                description: 'Safety and notification preferences updated.',
                variant: 'success',
              });
            }}
            onRequestEmailChange={async (email) => {
              await requestEmailUpdate(email);
              addToast({
                title: 'Verification email sent',
                description: `Check ${email} to confirm your new email address.`,
                variant: 'success',
              });
            }}
            onToggleTheme={async (nextTheme) => {
              applyDocumentTheme(nextTheme);
              if (settings) {
                await saveAppSettings(firebaseUser.uid, {
                  theme: nextTheme,
                  notifyOnSos: settings.notifyOnSos,
                  notifyOnContactChange: settings.notifyOnContactChange,
                  shareLocationByDefault: settings.shareLocationByDefault,
                  sosCooldownSeconds: settings.sosCooldownSeconds,
                });
              }
            }}
          />
        )}

        {activeSection === 'admin' && (
          <AdminDashboardView
            currentUid={firebaseUser.uid}
            isAdmin={isAdmin}
            onToast={addToast}
          />
        )}
      </AppShell>

      <SosModalFlow
        state={sosFlow}
        onCancel={() => setSosFlow({ step: 'idle' })}
        onConfirm={() => void handleConfirmSos()}
        onClose={() => setSosFlow({ step: 'idle' })}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafetyAppContent />
    </ErrorBoundary>
  );
}
