import type { SavedAudioItem } from '../types/tts';

const DB_NAME = 'voixclaire-offline-db';
const DB_VERSION = 1;
const RECORDINGS_STORE = 'recordings';
const PREVIEWS_STORE = 'previews';

interface PreviewRecord {
  voiceName: string;
  audioBlob: Blob;
  cachedAt: number;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB non disponible dans ce navigateur.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECORDINGS_STORE)) {
        const store = db.createObjectStore(RECORDINGS_STORE, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(PREVIEWS_STORE)) {
        db.createObjectStore(PREVIEWS_STORE, { keyPath: 'voiceName' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Impossible d'ouvrir la bibliothèque locale."));
  });
}

export async function listRecordings(): Promise<SavedAudioItem[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(RECORDINGS_STORE, 'readonly');
    const store = tx.objectStore(RECORDINGS_STORE);
    const request = store.getAll();

    request.onsuccess = () => {
      const items = (request.result as SavedAudioItem[]).sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    request.onerror = () => reject(request.error ?? new Error('Lecture de la bibliothèque impossible.'));
    tx.oncomplete = () => db.close();
  });
}

export async function saveRecording(item: SavedAudioItem): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(RECORDINGS_STORE, 'readwrite');
    const store = tx.objectStore(RECORDINGS_STORE);
    store.put(item);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Impossible d'enregistrer l'audio hors ligne."));
    };
  });
}

export async function updateRecordingTitle(id: string, title: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(RECORDINGS_STORE, 'readwrite');
    const store = tx.objectStore(RECORDINGS_STORE);
    const getReq = store.get(id);

    getReq.onsuccess = () => {
      const existing = getReq.result as SavedAudioItem | undefined;
      if (!existing) {
        return;
      }
      store.put({ ...existing, title });
    };

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Renommage impossible.'));
    };
  });
}

export async function deleteRecording(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(RECORDINGS_STORE, 'readwrite');
    const store = tx.objectStore(RECORDINGS_STORE);
    store.delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Suppression impossible.'));
    };
  });
}

export async function getCachedVoicePreview(voiceName: string): Promise<Blob | null> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(PREVIEWS_STORE, 'readonly');
      const store = tx.objectStore(PREVIEWS_STORE);
      const req = store.get(voiceName);

      req.onsuccess = () => {
        const record = req.result as PreviewRecord | undefined;
        resolve(record?.audioBlob ?? null);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function cacheVoicePreview(voiceName: string, audioBlob: Blob): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PREVIEWS_STORE, 'readwrite');
      const store = tx.objectStore(PREVIEWS_STORE);
      const record: PreviewRecord = {
        voiceName,
        audioBlob,
        cachedAt: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Non-critical cache failure
  }
}

export async function listCachedPreviewNames(): Promise<string[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(PREVIEWS_STORE, 'readonly');
      const store = tx.objectStore(PREVIEWS_STORE);
      const req = store.getAllKeys();
      req.onsuccess = () => resolve((req.result as string[]) ?? []);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}
