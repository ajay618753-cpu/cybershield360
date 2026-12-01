import type {
  ActivityRecord,
  AnalysisReport,
  AppPreferences,
  CheckupState,
  CyberShieldExportBundle,
  NotificationItem,
  TrainingProgress,
  UserProfile,
} from '../types/cybershield';

const DB_NAME = 'cybershield360_db';
const DB_VERSION = 1;
const STORE_REPORTS = 'reports';
const STORE_ACTIVITIES = 'activities';

const LS_KEYS = {
  PROFILE: 'cs360_profile',
  PREFERENCES: 'cs360_preferences',
  CHECKUP: 'cs360_checkup',
  TRAINING: 'cs360_training',
  NOTIFICATIONS: 'cs360_notifications',
} as const;

export const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Security Analyst',
  role: 'Cybersecurity Learner',
  organization: 'CyberShield 360 Workspace',
  email: 'analyst@local.workspace',
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'dark',
  notificationsEnabled: true,
  autoSaveReports: true,
  presentationMode: false,
  hasSeenWelcome: false,
};

export const DEFAULT_CHECKUP: CheckupState = {
  checkedIds: [],
  lastUpdated: null,
};

export const DEFAULT_TRAINING: TrainingProgress = {
  xp: 0,
  completedScenarioIds: [],
  scenarioScores: {},
  badges: [],
  completedIncidentIds: [],
  incidentScores: {},
  completedCourseIds: [],
  quizScores: {},
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

function safeReadArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function loadProfile(): UserProfile {
  return safeReadJson(LS_KEYS.PROFILE, DEFAULT_PROFILE);
}
export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(LS_KEYS.PROFILE, JSON.stringify(profile));
}

export function loadPreferences(): AppPreferences {
  return safeReadJson(LS_KEYS.PREFERENCES, DEFAULT_PREFERENCES);
}
export function savePreferences(prefs: AppPreferences): void {
  localStorage.setItem(LS_KEYS.PREFERENCES, JSON.stringify(prefs));
}

export function loadCheckup(): CheckupState {
  return safeReadJson(LS_KEYS.CHECKUP, DEFAULT_CHECKUP);
}
export function saveCheckup(state: CheckupState): void {
  localStorage.setItem(LS_KEYS.CHECKUP, JSON.stringify(state));
}

export function loadTraining(): TrainingProgress {
  return safeReadJson(LS_KEYS.TRAINING, DEFAULT_TRAINING);
}
export function saveTraining(training: TrainingProgress): void {
  localStorage.setItem(LS_KEYS.TRAINING, JSON.stringify(training));
}

export function loadNotifications(): NotificationItem[] {
  return safeReadArray(LS_KEYS.NOTIFICATIONS, []);
}
export function saveNotifications(items: NotificationItem[]): void {
  localStorage.setItem(LS_KEYS.NOTIFICATIONS, JSON.stringify(items.slice(0, 30)));
}

// IndexedDB wrapper with graceful localStorage fallback if IndexedDB is unavailable
const FALLBACK_REPORTS_KEY = 'cs360_reports_fallback';
const FALLBACK_ACTIVITIES_KEY = 'cs360_activities_fallback';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ACTIVITIES)) {
        db.createObjectStore(STORE_ACTIVITIES, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

async function idbGetAll<T>(storeName: string, fallbackKey: string): Promise<T[]> {
  try {
    const db = await openDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return safeReadArray<T>(fallbackKey, []);
  }
}

async function idbPut<T extends { id: string }>(
  storeName: string,
  item: T,
  fallbackKey: string
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = safeReadArray<T>(fallbackKey, []).filter((x) => x.id !== item.id);
    localStorage.setItem(fallbackKey, JSON.stringify([item, ...existing]));
  }
}

async function idbDelete(storeName: string, id: string, fallbackKey: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = safeReadArray<{ id: string }>(fallbackKey, []).filter((x) => x.id !== id);
    localStorage.setItem(fallbackKey, JSON.stringify(existing));
  }
}

async function idbClear(storeName: string, fallbackKey: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.removeItem(fallbackKey);
  }
}

export async function getAllReports(): Promise<AnalysisReport[]> {
  const rows = await idbGetAll<AnalysisReport>(STORE_REPORTS, FALLBACK_REPORTS_KEY);
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function putReport(report: AnalysisReport): Promise<void> {
  await idbPut(STORE_REPORTS, report, FALLBACK_REPORTS_KEY);
}

export async function deleteReportById(id: string): Promise<void> {
  await idbDelete(STORE_REPORTS, id, FALLBACK_REPORTS_KEY);
}

export async function clearAllReports(): Promise<void> {
  await idbClear(STORE_REPORTS, FALLBACK_REPORTS_KEY);
}

export async function getAllActivities(): Promise<ActivityRecord[]> {
  const rows = await idbGetAll<ActivityRecord>(STORE_ACTIVITIES, FALLBACK_ACTIVITIES_KEY);
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function putActivity(activity: ActivityRecord): Promise<void> {
  await idbPut(STORE_ACTIVITIES, activity, FALLBACK_ACTIVITIES_KEY);
}

export async function deleteActivityById(id: string): Promise<void> {
  await idbDelete(STORE_ACTIVITIES, id, FALLBACK_ACTIVITIES_KEY);
}

export async function clearAllActivities(): Promise<void> {
  await idbClear(STORE_ACTIVITIES, FALLBACK_ACTIVITIES_KEY);
}

export async function exportAllDataBundle(): Promise<CyberShieldExportBundle> {
  const [reports, activities] = await Promise.all([getAllReports(), getAllActivities()]);
  return {
    exportedAt: new Date().toISOString(),
    appVersion: '1.0.0',
    profile: loadProfile(),
    preferences: loadPreferences(),
    checkup: loadCheckup(),
    training: loadTraining(),
    reports,
    activities,
  };
}

export async function clearAllWorkspaceData(): Promise<void> {
  Object.values(LS_KEYS).forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem(FALLBACK_REPORTS_KEY);
  localStorage.removeItem(FALLBACK_ACTIVITIES_KEY);
  await Promise.all([clearAllReports(), clearAllActivities()]);
}
