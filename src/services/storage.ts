import type { ReadyroomDataset, UserPreferences } from '../types/readyroom';

const DB_NAME = 'readyroom_db';
const DB_VERSION = 1;
const PREFS_KEY = 'readyroom_preferences_v1';
const RECENT_SEARCHES_KEY = 'readyroom_recent_searches_v1';
const MAX_RECENT_SEARCHES = 6;

export const EMPTY_DATASET: ReadyroomDataset = {
  version: 1,
  workspaces: [],
  tasks: [],
  checklists: [],
  timeline: [],
  expenses: [],
  notes: [],
  activities: [],
};

const STORES = [
  'workspaces',
  'tasks',
  'checklists',
  'timeline',
  'expenses',
  'notes',
  'activities',
  'meta',
] as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  accentColor: 'violet',
  currency: 'USD',
  dateFormat: 'medium',
  density: 'comfortable',
  userName: '',
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage quota or private mode fallback
  }
}

export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function saveRecentSearchTerm(term: string): string[] {
  const cleaned = term.trim();
  if (!cleaned) return loadRecentSearches();
  const existing = loadRecentSearches().filter(
    (item) => item.toLowerCase() !== cleaned.toLowerCase()
  );
  const next = [cleaned, ...existing].slice(0, MAX_RECENT_SEARCHES);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Storage quota or private mode fallback
  }
  return next;
}

export function removeRecentSearchTerm(term: string): string[] {
  const next = loadRecentSearches().filter((item) => item !== term);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Storage quota or private mode fallback
  }
  return next;
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Storage quota or private mode fallback
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const storeName of STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result ?? []) as T[]);
    req.onerror = () => reject(req.error);
  });
}

function readMetaFlag(db: IDBDatabase, id: string): Promise<boolean> {
  return new Promise((resolve) => {
    const tx = db.transaction('meta', 'readonly');
    const store = tx.objectStore('meta');
    const req = store.get(id);
    req.onsuccess = () => resolve(Boolean(req.result?.value));
    req.onerror = () => resolve(false);
  });
}

export async function loadDataset(): Promise<ReadyroomDataset> {
  const db = await openDatabase();
  try {
    const initialized = await readMetaFlag(db, 'initialized');
    if (!initialized) {
      await writeFullDataset(EMPTY_DATASET, true);
      return EMPTY_DATASET;
    }

    const [workspaces, tasks, checklists, timeline, expenses, notes, activities] = await Promise.all([
      readAllFromStore<ReadyroomDataset['workspaces'][number]>(db, 'workspaces'),
      readAllFromStore<ReadyroomDataset['tasks'][number]>(db, 'tasks'),
      readAllFromStore<ReadyroomDataset['checklists'][number]>(db, 'checklists'),
      readAllFromStore<ReadyroomDataset['timeline'][number]>(db, 'timeline'),
      readAllFromStore<ReadyroomDataset['expenses'][number]>(db, 'expenses'),
      readAllFromStore<ReadyroomDataset['notes'][number]>(db, 'notes'),
      readAllFromStore<ReadyroomDataset['activities'][number]>(db, 'activities'),
    ]);

    activities.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    return {
      version: 1,
      workspaces,
      tasks,
      checklists,
      timeline,
      expenses,
      notes,
      activities,
    };
  } finally {
    db.close();
  }
}

export async function writeFullDataset(dataset: ReadyroomDataset, markInitialized = true): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([...STORES], 'readwrite');
    const collections = {
      workspaces: dataset.workspaces,
      tasks: dataset.tasks,
      checklists: dataset.checklists,
      timeline: dataset.timeline,
      expenses: dataset.expenses,
      notes: dataset.notes,
      activities: dataset.activities,
    } as const;

    for (const [storeName, items] of Object.entries(collections)) {
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
    }

    const metaStore = tx.objectStore('meta');
    metaStore.put({ id: 'initialized', value: markInitialized });

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save dataset to IndexedDB.'));
    };
  });
}

export async function putStoreRecord<T extends { id: string }>(
  storeName: Exclude<(typeof STORES)[number], 'meta'>,
  record: T
): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function deleteStoreRecord(
  storeName: Exclude<(typeof STORES)[number], 'meta'>,
  id: string
): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function resetAllData(): Promise<ReadyroomDataset> {
  await writeFullDataset(EMPTY_DATASET, true);
  return EMPTY_DATASET;
}
