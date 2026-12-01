export type UserRole = 'user' | 'admin';

export type AlertStatus = 'Active' | 'Acknowledged' | 'Resolved' | 'Cancelled';

export type AlertType =
  | 'SOS Emergency'
  | 'Medical'
  | 'Personal Safety'
  | 'Roadside';

export type NotificationType =
  | 'sos'
  | 'resolved'
  | 'contact'
  | 'profile'
  | 'security';

export interface UserPreferences {
  shareLocationByDefault: boolean;
  sosCooldownSeconds: number;
  defaultAlertType: AlertType;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  photoURL?: string | null;
  isActive: boolean;
  preferences?: UserPreferences;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface EmergencyContact {
  contactId: string;
  ownerUid: string;
  name: string;
  phone: string;
  email?: string | null;
  relationship: string;
  isPrimary: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface SosAlert {
  alertId: string;
  userId: string;
  userName: string;
  userPhone: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  mapUrl?: string | null;
  message?: string | null;
  status: AlertStatus;
  alertType: AlertType;
  createdAt: Date | null;
  updatedAt: Date | null;
  resolvedAt?: Date | null;
}

export interface NotificationItem {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedAlertId?: string | null;
  isRead: boolean;
  createdAt: Date | null;
}

export interface AppSettings {
  uid: string;
  theme: 'light' | 'dark';
  notifyOnSos: boolean;
  notifyOnContactChange: boolean;
  shareLocationByDefault: boolean;
  sosCooldownSeconds: number;
  updatedAt: Date | null;
}

export interface LocationSnapshot {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  mapUrl: string;
}

export type NavSection =
  | 'dashboard'
  | 'sos'
  | 'contacts'
  | 'history'
  | 'location'
  | 'tips'
  | 'notifications'
  | 'profile'
  | 'admin';

export interface DashboardStats {
  totalAlerts: number;
  activeAlerts: number;
  resolvedAlerts: number;
  totalContacts: number;
}
