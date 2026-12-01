import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  verifyBeforeUpdateEmail,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  AlertStatus,
  AlertType,
  AppSettings,
  EmergencyContact,
  NotificationItem,
  NotificationType,
  SosAlert,
  UserPreferences,
  UserProfile,
} from '../types/safety';
import { buildGoogleMapsUrl, sanitizeSosMessage } from '../utils/validation';

const BOOTSTRAPPED_ADMIN_EMAIL = 'vaavlehema@gmail.com';

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function generateDocId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`.slice(0, 128);
}

async function getIdTokenHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

export function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose at least 8 characters with uppercase and numbers.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes or reset your password.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completion.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). You can use Google Sign-In or enable Email/Password in Firebase Console.';
    case 'auth/requires-recent-login':
      return 'For your security, please log out and log back in before updating your email address.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export async function registerWithEmail(params: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<User> {
  const cred = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password,
  );
  await updateProfile(cred.user, { displayName: params.fullName.trim() });
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Email verification send is best-effort during registration
  }
  await ensureUserProfile(cred.user, {
    fullName: params.fullName.trim(),
    phone: params.phone.trim(),
  });
  return cred.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function loginWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(cred.user);
  return cred.user;
}

export async function sendResetPasswordEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(
  user: User,
  overrides?: { fullName?: string; phone?: string },
): Promise<void> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const isBootstrappedAdmin =
      (user.email ?? '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL &&
      user.emailVerified;

    if (!snap.exists()) {
      const displayName =
        overrides?.fullName?.trim() ||
        user.displayName?.trim() ||
        (user.email ? user.email.split('@')[0] : 'Safety User');
      const safeName =
        displayName.length >= 2 ? displayName.slice(0, 100) : 'Safety User';

      await setDoc(userRef, {
        uid: user.uid,
        fullName: safeName,
        email: user.email || '',
        phone: (overrides?.phone ?? user.phoneNumber ?? '').slice(0, 24),
        role: isBootstrappedAdmin ? 'admin' : 'user',
        photoURL: user.photoURL || null,
        isActive: true,
        preferences: {
          shareLocationByDefault: true,
          sosCooldownSeconds: 30,
          defaultAlertType: 'SOS Emergency',
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const settingsRef = doc(db, 'appSettings', user.uid);
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      const storedTheme =
        typeof localStorage !== 'undefined' &&
        localStorage.getItem('sos-theme') === 'dark'
          ? 'dark'
          : 'light';
      await setDoc(settingsRef, {
        uid: user.uid,
        theme: storedTheme,
        notifyOnSos: true,
        notifyOnContactChange: true,
        shareLocationByDefault: true,
        sosCooldownSeconds: 30,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeToUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        uid: String(d.uid),
        fullName: String(d.fullName ?? ''),
        email: String(d.email ?? ''),
        phone: String(d.phone ?? ''),
        role: d.role === 'admin' ? 'admin' : 'user',
        photoURL: d.photoURL ? String(d.photoURL) : null,
        isActive: d.isActive !== false,
        preferences: d.preferences as UserPreferences | undefined,
        createdAt: toDate(d.createdAt),
        updatedAt: toDate(d.updatedAt),
      });
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export function subscribeToAppSettings(
  uid: string,
  onData: (settings: AppSettings | null) => void,
): Unsubscribe {
  const path = `appSettings/${uid}`;
  return onSnapshot(
    doc(db, 'appSettings', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        uid: String(d.uid),
        theme: d.theme === 'dark' ? 'dark' : 'light',
        notifyOnSos: Boolean(d.notifyOnSos),
        notifyOnContactChange: Boolean(d.notifyOnContactChange),
        shareLocationByDefault: Boolean(d.shareLocationByDefault),
        sosCooldownSeconds: Number(d.sosCooldownSeconds ?? 30),
        updatedAt: toDate(d.updatedAt),
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, path),
  );
}

export async function saveAppSettings(
  uid: string,
  settings: Omit<AppSettings, 'uid' | 'updatedAt'>,
): Promise<void> {
  const path = `appSettings/${uid}`;
  try {
    await updateDoc(doc(db, 'appSettings', uid), {
      theme: settings.theme,
      notifyOnSos: settings.notifyOnSos,
      notifyOnContactChange: settings.notifyOnContactChange,
      shareLocationByDefault: settings.shareLocationByDefault,
      sosCooldownSeconds: settings.sosCooldownSeconds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    fullName: string;
    phone: string;
    photoURL?: string | null;
    preferences: UserPreferences;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, {
        displayName: updates.fullName.trim(),
        photoURL: updates.photoURL?.trim() || null,
      });
    }
    await updateDoc(doc(db, 'users', uid), {
      fullName: updates.fullName.trim(),
      phone: updates.phone.trim(),
      photoURL: updates.photoURL?.trim() || null,
      preferences: updates.preferences,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: uid,
      title: 'Profile updated',
      message: 'Your personal profile and safety preferences were saved.',
      type: 'profile',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function requestEmailUpdate(newEmail: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated.');
  await verifyBeforeUpdateEmail(user, newEmail.trim());
  await createNotification({
    userId: user.uid,
    title: 'Email verification sent',
    message: `A confirmation link was sent to ${newEmail.trim()} to complete your email change.`,
    type: 'security',
  });
}

// --- Emergency Contacts ---
export function subscribeToContacts(
  uid: string,
  onData: (contacts: EmergencyContact[]) => void,
): Unsubscribe {
  const path = 'emergencyContacts';
  const q = query(
    collection(db, path),
    where('ownerUid', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: EmergencyContact[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          contactId: String(d.contactId ?? docSnap.id),
          ownerUid: String(d.ownerUid),
          name: String(d.name ?? ''),
          phone: String(d.phone ?? ''),
          email: d.email ? String(d.email) : null,
          relationship: String(d.relationship ?? ''),
          isPrimary: Boolean(d.isPrimary),
          createdAt: toDate(d.createdAt),
          updatedAt: toDate(d.updatedAt),
        };
      });
      list.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function saveEmergencyContact(params: {
  uid: string;
  existingContactId?: string;
  name: string;
  phone: string;
  email?: string;
  relationship: string;
  isPrimary: boolean;
  currentContacts: EmergencyContact[];
  notifyOnChange?: boolean;
}): Promise<void> {
  const contactId = params.existingContactId || generateDocId('cnt');
  const path = `emergencyContacts/${contactId}`;
  try {
    const batch = writeBatch(db);
    if (params.isPrimary) {
      for (const existing of params.currentContacts) {
        if (existing.isPrimary && existing.contactId !== contactId) {
          batch.update(doc(db, 'emergencyContacts', existing.contactId), {
            isPrimary: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    const ref = doc(db, 'emergencyContacts', contactId);
    if (params.existingContactId) {
      batch.update(ref, {
        name: params.name.trim(),
        phone: params.phone.trim(),
        email: params.email?.trim() || null,
        relationship: params.relationship.trim(),
        isPrimary: params.isPrimary,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        contactId,
        ownerUid: params.uid,
        name: params.name.trim(),
        phone: params.phone.trim(),
        email: params.email?.trim() || null,
        relationship: params.relationship.trim(),
        isPrimary: params.isPrimary,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    if (params.notifyOnChange !== false) {
      await createNotification({
        userId: params.uid,
        title: params.existingContactId
          ? 'Emergency contact updated'
          : 'Emergency contact added',
        message: `${params.name.trim()} (${params.relationship.trim()}) saved to your trusted contacts.`,
        type: 'contact',
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      params.existingContactId ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function removeEmergencyContact(params: {
  uid: string;
  contact: EmergencyContact;
  notifyOnChange?: boolean;
}): Promise<void> {
  const path = `emergencyContacts/${params.contact.contactId}`;
  try {
    await deleteDoc(doc(db, 'emergencyContacts', params.contact.contactId));
    if (params.notifyOnChange !== false) {
      await createNotification({
        userId: params.uid,
        title: 'Emergency contact removed',
        message: `${params.contact.name} was removed from your emergency contacts.`,
        type: 'contact',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- SOS Alerts ---
export function subscribeToUserAlerts(
  uid: string,
  onData: (alerts: SosAlert[]) => void,
): Unsubscribe {
  const path = 'sosAlerts';
  const q = query(
    collection(db, path),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map(mapAlertDoc));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

function mapAlertDoc(docSnap: {
  id: string;
  data: () => Record<string, unknown>;
}): SosAlert {
  const d = docSnap.data();
  return {
    alertId: String(d.alertId ?? docSnap.id),
    userId: String(d.userId ?? ''),
    userName: String(d.userName ?? ''),
    userPhone: String(d.userPhone ?? ''),
    latitude: typeof d.latitude === 'number' ? d.latitude : null,
    longitude: typeof d.longitude === 'number' ? d.longitude : null,
    accuracy: typeof d.accuracy === 'number' ? d.accuracy : null,
    mapUrl: d.mapUrl ? String(d.mapUrl) : null,
    message: d.message ? String(d.message) : null,
    status: (d.status as AlertStatus) || 'Active',
    alertType: (d.alertType as AlertType) || 'SOS Emergency',
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt),
    resolvedAt: toDate(d.resolvedAt),
  };
}

export async function triggerSosAlert(params: {
  userProfile: UserProfile;
  alertType: AlertType;
  message?: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  cooldownSeconds: number;
  notifyOnSos?: boolean;
}): Promise<{ alert: SosAlert; serverNote: string }> {
  const headers = await getIdTokenHeader();
  const validateRes = await fetch('/api/sos/validate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({
      latitude: params.latitude,
      longitude: params.longitude,
      accuracy: params.accuracy,
      message: params.message,
      alertType: params.alertType,
      cooldownSeconds: params.cooldownSeconds,
    }),
  });

  if (!validateRes.ok) {
    const errPayload = (await validateRes.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(errPayload.error || 'Server SOS validation rejected the request.');
  }

  const validated = (await validateRes.json()) as {
    alertType: AlertType;
    latitude: number | null;
    longitude: number | null;
    accuracy: number | null;
    mapUrl: string | null;
    message: string | null;
    smsDispatch?: { note?: string };
  };

  const alertId = generateDocId('sos');
  const path = `sosAlerts/${alertId}`;

  const mapUrl =
    validated.latitude != null && validated.longitude != null
      ? validated.mapUrl || buildGoogleMapsUrl(validated.latitude, validated.longitude)
      : null;

  const cleanMsg = sanitizeSosMessage(validated.message);

  try {
    await setDoc(doc(db, 'sosAlerts', alertId), {
      alertId,
      userId: params.userProfile.uid,
      userName: params.userProfile.fullName,
      userPhone: params.userProfile.phone || '',
      latitude: validated.latitude,
      longitude: validated.longitude,
      accuracy: validated.accuracy,
      mapUrl,
      message: cleanMsg,
      status: 'Active',
      alertType: validated.alertType,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.notifyOnSos !== false) {
      await createNotification({
        userId: params.userProfile.uid,
        title: 'SOS alert successfully recorded',
        message:
          validated.latitude != null
            ? `${validated.alertType} logged with GPS location (${validated.latitude.toFixed(4)}, ${validated.longitude?.toFixed(4)}).`
            : `${validated.alertType} logged without GPS coordinates.`,
        type: 'sos',
        relatedAlertId: alertId,
      });
    }

    const now = new Date();
    return {
      alert: {
        alertId,
        userId: params.userProfile.uid,
        userName: params.userProfile.fullName,
        userPhone: params.userProfile.phone || '',
        latitude: validated.latitude,
        longitude: validated.longitude,
        accuracy: validated.accuracy,
        mapUrl,
        message: cleanMsg,
        status: 'Active',
        alertType: validated.alertType,
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
      },
      serverNote:
        validated.smsDispatch?.note ||
        'Alert recorded in Firestore database only. Call 112 directly for immediate emergency assistance.',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAlertStatus(params: {
  alert: SosAlert;
  nextStatus: AlertStatus;
  actorUid: string;
}): Promise<void> {
  const path = `sosAlerts/${params.alert.alertId}`;
  try {
    await updateDoc(doc(db, 'sosAlerts', params.alert.alertId), {
      status: params.nextStatus,
      resolvedAt:
        params.nextStatus === 'Resolved' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: params.alert.userId,
      title: `Alert marked ${params.nextStatus.toLowerCase()}`,
      message: `SOS alert ${params.alert.alertId} status changed from ${params.alert.status} to ${params.nextStatus}.`,
      type: 'resolved',
      relatedAlertId: params.alert.alertId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Notifications ---
export function subscribeToNotifications(
  uid: string,
  onData: (items: NotificationItem[]) => void,
): Unsubscribe {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            notificationId: String(d.notificationId ?? docSnap.id),
            userId: String(d.userId ?? ''),
            title: String(d.title ?? ''),
            message: String(d.message ?? ''),
            type: (d.type as NotificationType) || 'security',
            relatedAlertId: d.relatedAlertId ? String(d.relatedAlertId) : null,
            isRead: Boolean(d.isRead),
            createdAt: toDate(d.createdAt),
          };
        }),
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedAlertId?: string | null;
}): Promise<void> {
  const notificationId = generateDocId('ntf');
  const path = `notifications/${notificationId}`;
  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      userId: params.userId,
      title: params.title.slice(0, 120),
      message: params.message.slice(0, 500),
      type: params.type,
      relatedAlertId: params.relatedAlertId ?? null,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(
  items: NotificationItem[],
): Promise<void> {
  const unread = items.filter((i) => !i.isRead);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of unread) {
      batch.update(doc(db, 'notifications', item.notificationId), {
        isRead: true,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotificationItem(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Operations ---
export async function verifyServerAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    const headers = await getIdTokenHeader();
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { isAdmin?: boolean };
    if (data.isAdmin) return true;
  } catch {
    // Fallback to checking /admins/{uid} doc verified by Firestore security rules
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export function subscribeToAllUsers(
  onData: (users: UserProfile[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: String(d.uid ?? docSnap.id),
            fullName: String(d.fullName ?? ''),
            email: String(d.email ?? ''),
            phone: String(d.phone ?? ''),
            role: d.role === 'admin' ? 'admin' : 'user',
            photoURL: d.photoURL ? String(d.photoURL) : null,
            isActive: d.isActive !== false,
            preferences: d.preferences as UserPreferences | undefined,
            createdAt: toDate(d.createdAt),
            updatedAt: toDate(d.updatedAt),
          };
        }),
      );
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeToAllAlerts(
  onData: (alerts: SosAlert[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'sosAlerts';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map(mapAlertDoc));
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function adminToggleUserActive(
  targetUser: UserProfile,
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      isActive: !targetUser.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
