import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import {
  fetchAndActivate,
  getNumber,
  getRemoteConfig,
  getString,
  type RemoteConfig,
} from 'firebase/remote-config';
import type { RemoteThresholds, RequestedInferenceMode } from '../types/clinical';

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  }
}

const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: env.VITE_FIREBASE_APP_ID?.trim() || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    firebaseConfig.authDomain,
);

export const DEFAULT_REMOTE_THRESHOLDS: RemoteThresholds = {
  cloudModelName: 'gemini-4-hydrogen',
  defaultInferenceMode: 'PREFER_ON_DEVICE',
  urgentSystolicThreshold: 150,
  urgentSpo2Threshold: 93,
};

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  ai: AI;
  remoteConfig: RemoteConfig;
  appCheck: AppCheck | null;
  appCheckMode: 'recaptcha-enterprise' | 'debug-token' | 'disabled';
}

let cachedServices: FirebaseServices | null = null;

function createFirestoreWithOfflineCache(app: FirebaseApp): Firestore {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(app);
  }
}

function initAppCheck(app: FirebaseApp): {
  appCheck: AppCheck | null;
  mode: 'recaptcha-enterprise' | 'debug-token' | 'disabled';
} {
  const siteKey = env.VITE_RECAPTCHA_SITE_KEY?.trim() || '';
  const debugToken = env.VITE_APPCHECK_DEBUG_TOKEN?.trim() || '';
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  try {
    if (isLocalHost || env.DEV || debugToken) {
      (self as unknown as Window).FIREBASE_APPCHECK_DEBUG_TOKEN =
        debugToken && debugToken !== 'true' ? debugToken : true;

      const appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(
          siteKey || 'local-dev-debug-token-placeholder',
        ),
        isTokenAutoRefreshEnabled: true,
      });
      return { appCheck, mode: 'debug-token' };
    }

    if (siteKey) {
      const appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(siteKey),
        isTokenAutoRefreshEnabled: true,
      });
      return { appCheck, mode: 'recaptcha-enterprise' };
    }
  } catch (err) {
    console.warn('[RoundSync] App Check initialization warning:', err);
  }

  return { appCheck: null, mode: 'disabled' };
}

export function getFirebaseServices(): FirebaseServices | null {
  if (!isFirebaseConfigured) return null;
  if (cachedServices) return cachedServices;

  const app = initializeApp(firebaseConfig);
  const { appCheck, mode } = initAppCheck(app);
  const auth = getAuth(app);
  const db = createFirestoreWithOfflineCache(app);

  // Enable replay protection via short-lived limited-use App Check tokens when App Check is active.
  const ai = getAI(app, {
    backend: new GoogleAIBackend(),
    useLimitedUseAppCheckTokens: Boolean(appCheck),
  });

  const remoteConfig = getRemoteConfig(app);
  remoteConfig.settings.minimumFetchIntervalMillis = env.DEV ? 60_000 : 3_600_000;
  remoteConfig.defaultConfig = {
    cloud_model_name: DEFAULT_REMOTE_THRESHOLDS.cloudModelName,
    default_inference_mode: DEFAULT_REMOTE_THRESHOLDS.defaultInferenceMode,
    urgent_systolic_threshold: DEFAULT_REMOTE_THRESHOLDS.urgentSystolicThreshold,
    urgent_spo2_threshold: DEFAULT_REMOTE_THRESHOLDS.urgentSpo2Threshold,
  };

  cachedServices = {
    app,
    auth,
    db,
    ai,
    remoteConfig,
    appCheck,
    appCheckMode: mode,
  };

  return cachedServices;
}

export async function loadRemoteThresholds(): Promise<RemoteThresholds> {
  const services = getFirebaseServices();
  if (!services) return DEFAULT_REMOTE_THRESHOLDS;

  try {
    await fetchAndActivate(services.remoteConfig);
  } catch {
    // Offline or first load: fall back cleanly to in-app Remote Config defaults.
  }

  const rawModel = getString(services.remoteConfig, 'cloud_model_name').trim();
  const rawMode = getString(services.remoteConfig, 'default_inference_mode').trim();
  const systolic = getNumber(services.remoteConfig, 'urgent_systolic_threshold');
  const spo2 = getNumber(services.remoteConfig, 'urgent_spo2_threshold');

  const validMode: RequestedInferenceMode =
    rawMode === 'ONLY_ON_DEVICE' || rawMode === 'ONLY_IN_CLOUD'
      ? rawMode
      : 'PREFER_ON_DEVICE';

  return {
    cloudModelName: rawModel || DEFAULT_REMOTE_THRESHOLDS.cloudModelName,
    defaultInferenceMode: validMode,
    urgentSystolicThreshold:
      Number.isFinite(systolic) && systolic > 90
        ? systolic
        : DEFAULT_REMOTE_THRESHOLDS.urgentSystolicThreshold,
    urgentSpo2Threshold:
      Number.isFinite(spo2) && spo2 > 75
        ? spo2
        : DEFAULT_REMOTE_THRESHOLDS.urgentSpo2Threshold,
  };
}
