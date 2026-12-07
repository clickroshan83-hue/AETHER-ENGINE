import {
  migrateProject,
  summarizeProject,
  type Project,
  type ProjectSummary,
} from '@aether/project-format';

/**
 * IndexedDB persistence.
 *  - `projects` store: one record per project (the full project JSON).
 *  - `assets` store: imported file bytes, keyed `<projectId>/<assetId>`.
 */

const DB_NAME = 'aether-engine';
const DB_VERSION = 1;
const PROJECTS = 'projects';
const ASSETS = 'assets';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser does not provide IndexedDB storage.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PROJECTS)) db.createObjectStore(PROJECTS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(ASSETS)) db.createObjectStore(ASSETS);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local storage.'));
    request.onblocked = () => reject(new Error('Local storage is blocked by another tab.'));
  });
  dbPromise.catch(() => {
    dbPromise = null; // allow a retry on the next call
  });
  return dbPromise;
}

async function run<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const request = fn(tx.objectStore(storeName));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error ?? new Error('Storage transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('Storage transaction was aborted.'));
  });
}

export interface ProjectList {
  summaries: ProjectSummary[];
  /** Number of stored projects that could not be read (corrupt or from a newer version). */
  unreadable: number;
}

export async function listProjects(): Promise<ProjectList> {
  const records = await run<unknown[]>(PROJECTS, 'readonly', (s) => s.getAll());
  const summaries: ProjectSummary[] = [];
  let unreadable = 0;
  for (const record of records) {
    try {
      summaries.push(summarizeProject(migrateProject(record)));
    } catch {
      unreadable += 1;
    }
  }
  summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return { summaries, unreadable };
}

/** Returns the project, or undefined if it does not exist. Throws if it is unreadable. */
export async function loadProject(id: string): Promise<Project | undefined> {
  const record = await run<unknown>(PROJECTS, 'readonly', (s) => s.get(id));
  if (record === undefined) return undefined;
  return migrateProject(record);
}

export async function saveProject(project: Project): Promise<void> {
  await run(PROJECTS, 'readwrite', (s) => s.put(project));
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([PROJECTS, ASSETS], 'readwrite');
    tx.objectStore(PROJECTS).delete(id);
    tx.objectStore(ASSETS).delete(IDBKeyRange.bound(`${id}/`, `${id}/￿`));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not delete the project.'));
    tx.onabort = () => reject(tx.error ?? new Error('Deleting the project was aborted.'));
  });
}

const assetKey = (projectId: string, assetId: string) => `${projectId}/${assetId}`;

export async function putAsset(projectId: string, assetId: string, blob: Blob): Promise<void> {
  await run(ASSETS, 'readwrite', (s) => s.put(blob, assetKey(projectId, assetId)));
}

export async function getAsset(projectId: string, assetId: string): Promise<Blob | undefined> {
  return run<Blob | undefined>(ASSETS, 'readonly', (s) => s.get(assetKey(projectId, assetId)));
}

export async function deleteAsset(projectId: string, assetId: string): Promise<void> {
  await run(ASSETS, 'readwrite', (s) => s.delete(assetKey(projectId, assetId)));
}

/** Removes every project and asset stored by AETHER ENGINE in this browser. */
export async function clearAllData(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([PROJECTS, ASSETS], 'readwrite');
    tx.objectStore(PROJECTS).clear();
    tx.objectStore(ASSETS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not clear local data.'));
    tx.onabort = () => reject(tx.error ?? new Error('Clearing local data was aborted.'));
  });
}
