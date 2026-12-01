import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseClientConfig {
  projectId?: string;
}

function loadFirebaseConfig(): FirebaseClientConfig {
  const configPath = path.join(__dirname, 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseClientConfig;
  } catch {
    return {};
  }
}

const firebaseConfig = loadFirebaseConfig();
const hasValidProject =
  typeof firebaseConfig.projectId === 'string' &&
  firebaseConfig.projectId.length > 0 &&
  firebaseConfig.projectId !== 'remixed-project-id';

const adminApp = hasValidProject
  ? getApps().length > 0
    ? getApp()
    : initializeApp({ projectId: firebaseConfig.projectId })
  : null;

const BOOTSTRAPPED_ADMIN_EMAIL = 'vaavlehema@gmail.com';

function getAllowedAdminEmails(): Set<string> {
  const emails = new Set<string>([BOOTSTRAPPED_ADMIN_EMAIL]);
  const extra = process.env.ADMIN_EMAILS ?? '';
  for (const raw of extra.split(',')) {
    const cleaned = raw.trim().toLowerCase();
    if (cleaned) emails.add(cleaned);
  }
  return emails;
}

function isSmsGatewayConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER,
  );
}

interface AuthedRequest extends Request {
  firebaseUser?: DecodedIdToken;
}

// In-memory rate-limit / cooldown tracker per UID for server-side duplicate SOS prevention
const lastSosByUid = new Map<string, number>();

async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization Bearer token.' });
    return;
  }
  if (!adminApp) {
    res.status(503).json({ error: 'Firebase project is not configured on the server.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    req.firebaseUser = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase authentication token.' });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      firebaseConfigured: hasValidProject,
      smsGatewayConfigured: isSmsGatewayConfigured(),
      emergencyNumber: '112',
    });
  });

  app.post('/api/admin/verify', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const user = req.firebaseUser;
    if (!user) {
      res.status(401).json({ isAdmin: false });
      return;
    }
    const email = (user.email ?? '').toLowerCase();
    const isVerified = user.email_verified === true;
    const allowed = getAllowedAdminEmails();
    const isAdmin = isVerified && allowed.has(email);
    res.json({
      isAdmin,
      uid: user.uid,
      email: user.email ?? null,
      emailVerified: isVerified,
    });
  });

  app.post('/api/sos/validate', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const user = req.firebaseUser;
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const body = (req.body ?? {}) as {
      latitude?: unknown;
      longitude?: unknown;
      accuracy?: unknown;
      message?: unknown;
      alertType?: unknown;
      cooldownSeconds?: unknown;
    };

    const cooldownSeconds =
      typeof body.cooldownSeconds === 'number' &&
      body.cooldownSeconds >= 5 &&
      body.cooldownSeconds <= 300
        ? body.cooldownSeconds
        : 30;

    const now = Date.now();
    const previous = lastSosByUid.get(user.uid);
    if (previous && (now - previous) / 1000 < cooldownSeconds) {
      const remaining = Math.ceil(cooldownSeconds - (now - previous) / 1000);
      res.status(429).json({
        error: `SOS cooldown active. Please wait ${remaining} seconds before triggering another alert.`,
        remainingSeconds: remaining,
      });
      return;
    }

    const allowedTypes = new Set([
      'SOS Emergency',
      'Medical',
      'Personal Safety',
      'Roadside',
    ]);
    const alertType =
      typeof body.alertType === 'string' && allowedTypes.has(body.alertType)
        ? body.alertType
        : 'SOS Emergency';

    let latitude: number | null = null;
    let longitude: number | null = null;
    let accuracy: number | null = null;

    if (body.latitude != null || body.longitude != null) {
      if (
        typeof body.latitude !== 'number' ||
        typeof body.longitude !== 'number' ||
        !Number.isFinite(body.latitude) ||
        !Number.isFinite(body.longitude) ||
        body.latitude < -90 ||
        body.latitude > 90 ||
        body.longitude < -180 ||
        body.longitude > 180
      ) {
        res.status(400).json({ error: 'Invalid GPS coordinates provided.' });
        return;
      }
      latitude = Number(body.latitude.toFixed(6));
      longitude = Number(body.longitude.toFixed(6));
      if (
        typeof body.accuracy === 'number' &&
        Number.isFinite(body.accuracy) &&
        body.accuracy >= 0 &&
        body.accuracy <= 100000
      ) {
        accuracy = Math.round(body.accuracy);
      }
    }

    const sanitizedMessage =
      typeof body.message === 'string'
        ? body.message.trim().slice(0, 500) || null
        : null;

    lastSosByUid.set(user.uid, now);

    res.json({
      valid: true,
      alertType,
      latitude,
      longitude,
      accuracy,
      mapUrl:
        latitude !== null && longitude !== null
          ? `https://www.google.com/maps?q=${latitude},${longitude}`
          : null,
      message: sanitizedMessage,
      serverTimestampIso: new Date(now).toISOString(),
      smsDispatch: {
        configured: isSmsGatewayConfigured(),
        dispatched: false,
        note: isSmsGatewayConfigured()
          ? 'SMS provider credentials detected; server webhook ready.'
          : 'Prototype mode: SOS alert is recorded in Firestore only. No SMS or emergency service dispatch was sent.',
      },
    });
  });

  app.post(
    '/api/notifications/sms-dispatch',
    requireFirebaseAuth,
    (req: AuthedRequest, res: Response) => {
      const configured = isSmsGatewayConfigured();
      if (!configured) {
        res.json({
          configured: false,
          dispatched: false,
          message:
            'No SMS gateway (Twilio) is configured on the server. Alert saved to Firestore only.',
        });
        return;
      }
      // Production Twilio REST dispatch hook (requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)
      const body = (req.body ?? {}) as { alertId?: unknown };
      res.json({
        configured: true,
        dispatched: false,
        alertId: typeof body.alertId === 'string' ? body.alertId : null,
        message: 'SMS gateway environment variables detected and ready for provider integration.',
      });
    },
  );

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Emergency SOS server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
