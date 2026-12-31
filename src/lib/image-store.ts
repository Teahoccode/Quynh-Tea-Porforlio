import { fromBase64, sealBytes, toBase64, unsealBytes } from './vault';

/*
 * Pictures of the private space. They are too big for localStorage, so they live in IndexedDB,
 * each one encrypted with the picture key that is kept inside the password-locked data.
 */
interface StoredImage { id: string; type: string; iv: Uint8Array; data: ArrayBuffer; unusedSince: number }
export interface BackupImage { id: string; type: string; iv: string; data: string }

const DATABASE = 'private-space';
const STORE = 'images';
const LONGEST_SIDE = 1800;
/** The online space refuses anything much larger. Only animated pictures ever get near it. */
const LARGEST_FILE = 8 * 1024 * 1024;
const KEEP_UNUSED = 7 * 24 * 60 * 60 * 1000;

const openDatabase = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

/** Runs one transaction and waits until it is really on disk */
async function transact<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request ? request.result : undefined);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** Smaller copy of a photo. Redrawing it also drops hidden details such as the place it was taken. */
export async function shrinkImage(file: Blob): Promise<Blob> {
  if (file.type === 'image/gif' && file.size <= LARGEST_FILE) return file; // redrawing stops the animation
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Browsers that cannot write WebP return PNG instead, which is larger but still correct
  const blob = await new Promise<Blob | null>((resolve) => { canvas.toBlob(resolve, 'image/webp', 0.86); });
  if (!blob) throw new Error('The picture could not be converted');
  return blob;
}

export async function saveImage(id: string, image: Blob, key: string) {
  const { iv, data } = await sealBytes(key, await image.arrayBuffer());
  const stored: StoredImage = { id, type: image.type, iv, data, unusedSince: 0 };
  await transact('readwrite', (store) => { store.put(stored); });
}

export async function readImage(id: string, key: string): Promise<Blob | null> {
  const stored = await transact<StoredImage | undefined>('readonly', (store) => store.get(id));
  return stored ? new Blob([await unsealBytes(key, stored.iv, stored.data)], { type: stored.type }) : null;
}

/** Encrypts every picture that has one key again with another key. All others are left alone. */
export async function rekeyImages(from: string, to: string) {
  const ids = (await transact<IDBValidKey[]>('readonly', (store) => store.getAllKeys())) || [];
  for (const id of ids.map(String)) {
    const image = await readImage(id, from).catch(() => null);
    if (image) await saveImage(id, image, to);
  }
}

/** Encrypted pictures as text, for the backup file */
export async function exportImages(ids: string[]): Promise<BackupImage[]> {
  const images: BackupImage[] = [];
  for (const id of ids) {
    const stored = await transact<StoredImage | undefined>('readonly', (store) => store.get(id));
    if (stored) images.push({ id, type: stored.type, iv: toBase64(stored.iv), data: toBase64(new Uint8Array(stored.data)) });
  }
  return images;
}

export const importImages = (images: BackupImage[]) => transact('readwrite', (store) => {
  images.forEach(({ id, type, iv, data }) => {
    store.put({ id, type, iv: fromBase64(iv), data: fromBase64(data).buffer, unusedSince: 0 });
  });
});

/** Deletes pictures that no page has used for a week, so a moved picture or an older backup never loses one at once */
export async function pruneImages(used: string[]) {
  const all = (await transact<StoredImage[]>('readonly', (store) => store.getAll())) || [];
  const now = Date.now();
  await transact('readwrite', (store) => {
    all.forEach((image) => {
      const inUse = used.includes(image.id);
      if (!inUse && !image.unusedSince) store.put({ ...image, unusedSince: now });
      else if (inUse && image.unusedSince) store.put({ ...image, unusedSince: 0 });
      else if (!inUse && now - image.unusedSince > KEEP_UNUSED) store.delete(image.id);
    });
  });
}

export const clearImages = () => transact('readwrite', (store) => { store.clear(); });
