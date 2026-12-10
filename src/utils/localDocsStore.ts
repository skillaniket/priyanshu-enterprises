import { UploadedDocument } from '../types/portal';

const DB_NAME = 'priyanshu_enterprises_docs_v1';
const STORE_NAME = 'attachments';
const DB_VERSION = 1;

function openDocsDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'submissionId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function saveLocalAttachments(
  submissionId: string,
  documents: UploadedDocument[]
): Promise<void> {
  if (!documents.length) return;
  const db = await openDocsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ submissionId, documents });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export async function getLocalAttachments(submissionId: string): Promise<UploadedDocument[]> {
  const db = await openDocsDb();
  if (!db) return [];
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(submissionId);
    req.onsuccess = () => {
      const result = req.result as { documents?: UploadedDocument[] } | undefined;
      db.close();
      resolve(Array.isArray(result?.documents) ? result.documents : []);
    };
    req.onerror = () => {
      db.close();
      resolve([]);
    };
  });
}

export async function deleteLocalAttachments(submissionId: string): Promise<void> {
  const db = await openDocsDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(submissionId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}
