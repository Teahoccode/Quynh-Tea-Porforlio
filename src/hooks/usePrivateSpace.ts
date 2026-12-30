import { useCallback, useEffect, useRef, useState } from 'react';
import { BackupImage, clearImages, exportImages, importImages, pruneImages, readImage, saveImage, shrinkImage } from '../lib/image-store';
import { createKey, newPictureKey, parseVault, seal, unlock, unseal, VaultFile, VaultKey } from '../lib/vault';
import { emptyData, newId, picturesIn, PrivateData, readData } from '../data/private-space';

export const STORAGE_KEY = 'private-space';
/** Changes whenever a tab unlocks, so the space is open in one tab at a time and tabs never overwrite each other */
export const ACTIVE_KEY = 'private-space-tab';
const SAVE_DELAY = 400;
const IDLE_LIMIT = 15 * 60 * 1000; // locks itself after 15 minutes without a click or key press

const readStored = () => {
  const text = localStorage.getItem(STORAGE_KEY);
  return text === null ? null : parseVault(text);
};
const store = (file: VaultFile) => localStorage.setItem(STORAGE_KEY, JSON.stringify(file));

export interface Backup { vault: VaultFile; images: BackupImage[] }

/** Reads a backup file; null when it is something else. Backups from before pictures existed have no `images`. */
export function parseBackup(text: string): Backup | null {
  const vault = parseVault(text);
  if (!vault) return null;
  const { images = [] } = JSON.parse(text);
  const valid = Array.isArray(images)
    && images.every((item) => item && [item.id, item.type, item.iv, item.data].every((part) => typeof part === 'string'));
  return valid ? { vault, images } : null;
}

export type SaveState = 'saved' | 'saving' | 'failed';

/** Lives in App, so unsaved text survives a visit to another page. App locks it when the page is left. */
export function usePrivateSpace() {
  const [exists, setExists] = useState(() => localStorage.getItem(STORAGE_KEY) !== null);
  const [data, setData] = useState<PrivateData | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');

  const session = useRef<VaultKey | null>(null);
  const latest = useRef<PrivateData>(emptyData);
  const dirty = useRef(false);
  const timer = useRef<number>();
  const unsaved = useRef(false);
  unsaved.current = data !== null && saveState !== 'saved';
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const start = (key: VaultKey, content: PrivateData) => {
    session.current = key;
    latest.current = content;
    dirty.current = false;
    setExists(true);
    setSaveState('saved');
    setData(content);
    try { localStorage.setItem(ACTIVE_KEY, newId()); } catch { /* storage is full: saving reports it */ }
    pruneImages(picturesIn(content.journal)).catch(() => undefined); // tidying up can wait until next time
  };

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    session.current = null;
    latest.current = emptyData;
    dirty.current = false;
    setSaveState('saved');
    setData(null);
  }, []);

  /** Writes pending changes, one save at a time. Resolves to false when the browser refused to store them. */
  const flush = useCallback((): Promise<boolean> => {
    window.clearTimeout(timer.current);
    const run = queue.current.then(async () => {
      const key = session.current;
      if (!dirty.current || !key) return true;
      dirty.current = false;
      try {
        const file = await seal(key, latest.current);
        if (session.current !== key) return true; // locked from another tab meanwhile
        store(file);
        if (!dirty.current) setSaveState('saved');
        return true;
      } catch {
        dirty.current = true;
        setSaveState('failed');
        return false;
      }
    });
    queue.current = run;
    return run;
  }, []);

  const update = useCallback((change: (current: PrivateData) => PrivateData) => {
    if (!session.current) return;
    latest.current = change(latest.current);
    dirty.current = true;
    setData(latest.current);
    setSaveState('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, SAVE_DELAY);
  }, [flush]);

  /** Stays open when the last changes could not be saved, so nothing is lost silently */
  const lock = useCallback(async () => {
    while (dirty.current) {
      if (!(await flush())) return;
    }
    await queue.current;
    close();
  }, [flush, close]);

  const create = async (password: string) => {
    const key = await createKey(password);
    store(await seal(key, emptyData));
    // Ask the browser not to clear this storage when the disk is full
    navigator.storage?.persist?.().catch(() => undefined);
    start(key, emptyData);
  };

  const open = async (password: string) => {
    const file = readStored();
    if (!file) throw new Error('The saved data is damaged');
    const { key, content } = await unlock(file, password);
    start(key, readData(content));
  };

  /** Replaces what is in this browser, but only once the backup has really been opened */
  const restore = async ({ vault, images }: Backup, password: string) => {
    const { key, content } = await unlock(vault, password);
    if (images.length) await importImages(images);
    store(vault);
    start(key, readData(content));
  };

  const changePassword = async (current: string, next: string) => {
    const previous = session.current;
    if (!(await flush())) throw new Error('Not saved');
    const file = readStored();
    if (!file) throw new Error('The saved data is damaged');
    await unlock(file, current);
    const key = await createKey(next);
    // Locked while the new key was being made: the content is gone from memory, so saving now would erase it
    if (!previous || session.current !== previous) throw new Error('Locked');
    session.current = key;
    dirty.current = true;
    if (!(await flush())) {
      session.current = previous;
      throw new Error('Not saved');
    }
  };

  const erase = () => {
    localStorage.removeItem(STORAGE_KEY);
    clearImages().catch(() => undefined);
    close();
    setExists(false);
  };

  /** The encrypted file, with every change up to now and the pictures in use */
  const backup = async (): Promise<{ text: string; missing: number } | null> => {
    if (!(await flush())) return null;
    const vault = readStored();
    const ids = Array.from(new Set(picturesIn(latest.current.journal)));
    const images = await exportImages(ids);
    return vault && { text: JSON.stringify({ ...vault, images }), missing: ids.length - images.length };
  };

  /** Stores an encrypted copy and returns its id */
  const addImage = useCallback(async (file: Blob) => {
    const image = await shrinkImage(file);
    if (!session.current) throw new Error('Locked');
    if (!latest.current.pictureKey) update((current) => ({ ...current, pictureKey: newPictureKey() }));
    const id = newId();
    await saveImage(id, image, latest.current.pictureKey);
    return id;
  }, [update]);

  const loadImage = useCallback(async (id: string) => (
    latest.current.pictureKey ? readImage(id, latest.current.pictureKey) : null
  ), []);

  useEffect(() => {
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    const warnBeforeClosing = (event: BeforeUnloadEvent) => {
      if (!unsaved.current) return;
      flush();
      event.preventDefault();
      event.returnValue = '';
    };
    // Another tab saved: show its version here instead of overwriting it later
    const followOtherTab = async (event: StorageEvent) => {
      if (event.key === ACTIVE_KEY) { lock(); return; }
      if (event.key !== STORAGE_KEY) return;
      setExists(event.newValue !== null);
      const key = session.current;
      if (!key) return;
      const file = event.newValue && parseVault(event.newValue);
      if (!file) { close(); return; }
      try {
        const content = readData(await unseal(file, key));
        if (dirty.current || session.current !== key) return;
        latest.current = content;
        setData(content);
      } catch {
        close(); // the password was changed in the other tab
      }
    };
    document.addEventListener('visibilitychange', saveWhenHidden);
    window.addEventListener('beforeunload', warnBeforeClosing);
    window.addEventListener('storage', followOtherTab);
    return () => {
      document.removeEventListener('visibilitychange', saveWhenHidden);
      window.removeEventListener('beforeunload', warnBeforeClosing);
      window.removeEventListener('storage', followOtherTab);
      flush();
    };
  }, [flush, close, lock]);

  const isOpen = data !== null;
  useEffect(() => {
    if (!isOpen) return;
    let lastUse = Date.now();
    const check = () => { if (Date.now() - lastUse > IDLE_LIMIT) lock(); };
    const used = () => {
      check(); // the first click after the computer slept must not count as activity
      if (Date.now() - lastUse <= IDLE_LIMIT) lastUse = Date.now();
    };
    const interval = window.setInterval(check, 20000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pointerdown', used);
    window.addEventListener('keydown', used);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pointerdown', used);
      window.removeEventListener('keydown', used);
    };
  }, [isOpen, lock]);

  return { exists, data, saveState, create, open, restore, update, lock, changePassword, erase, backup, addImage, loadImage };
}

export type PrivateSpace = ReturnType<typeof usePrivateSpace>;
