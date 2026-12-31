import { useCallback, useEffect, useRef, useState } from 'react';
import { BackupImage, clearImages, exportImages, importImages, pruneImages, readImage, rekeyImages, saveImage, shrinkImage } from '../lib/image-store';
import { mergeSpaces, same } from '../lib/merge-space';
import { copyLine, hasOnlineSpace, loadImageOnline, loadSpace, NotAllowed, saveSpace, spaceInfo, SpaceInfo, Unreachable } from '../lib/online-space';
import { joinSpaces, OnlineState, OnlineSync } from '../lib/online-sync';
import { accessToken, createKey, newPictureKey, parseVault, seal, unlock, unseal, VaultFile, VaultKey, WrongPassword } from '../lib/vault';
import { emptyData, newId, picturesIn, PrivateData, readData } from '../data/private-space';

export const STORAGE_KEY = 'private-space';
/** Changes whenever a tab unlocks, so the space is open in one tab at a time and tabs never overwrite each other */
export const ACTIVE_KEY = 'private-space-tab';
/** The last version this browser and the online space had in common, encrypted like the rest */
export const SHARED_KEY = 'private-space-shared';
/** Spaces found in this browser that another password locks. They wait here until the owner adds them. */
export const WAITING_KEY = 'private-space-waiting';
const SAVE_DELAY = 400;
const SEND_DELAY = 2000;
const LOOK_AGAIN = 45 * 1000; // how often an open space looks for changes from other devices
const LAST_CHANCE = 4000; // longest wait for the online copy when locking
const IDLE_LIMIT = 15 * 60 * 1000; // locks itself after 15 minutes without a click or key press

const readStored = () => {
  const text = localStorage.getItem(STORAGE_KEY);
  return text === null ? null : parseVault(text);
};
const store = (file: VaultFile) => localStorage.setItem(STORAGE_KEY, JSON.stringify(file));

/** `localIv` names the saved file that holds nothing beyond the shared version */
interface Shared { version: number; file: VaultFile; localIv: string }
const readShared = (): Shared | null => {
  try {
    const { version, file, localIv } = JSON.parse(localStorage.getItem(SHARED_KEY) || '');
    const vault = parseVault(JSON.stringify(file));
    return vault && Number.isFinite(version) ? { version, file: vault, localIv: String(localIv) } : null;
  } catch {
    return null;
  }
};
const writeShared = (shared: Shared) => {
  // Without it nothing is lost: the next merge then keeps everything from both sides
  try { localStorage.setItem(SHARED_KEY, JSON.stringify(shared)); } catch { localStorage.removeItem(SHARED_KEY); }
};

const readWaiting = (): VaultFile[] => {
  try {
    const list = JSON.parse(localStorage.getItem(WAITING_KEY) || '[]');
    return list.map((item: unknown) => parseVault(JSON.stringify(item))).filter(Boolean);
  } catch {
    return [];
  }
};
const writeWaiting = (list: VaultFile[]) => {
  if (list.length) localStorage.setItem(WAITING_KEY, JSON.stringify(list));
  else localStorage.removeItem(WAITING_KEY);
};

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

/** The connection broke while the password was changing, so either one can be right now */
export class Unconfirmed extends Error {}

export type SaveState = 'saved' | 'saving' | 'failed';
interface Online { token: string; version: number; base: PrivateData | null }

/** Lives in App, so unsaved text survives a visit to another page. App locks it when the page is left. */
export function usePrivateSpace() {
  const [exists, setExists] = useState(() => localStorage.getItem(STORAGE_KEY) !== null);
  const [data, setData] = useState<PrivateData | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [onlineState, setOnlineState] = useState<OnlineState>('off');
  const [copiedAt, setCopiedAt] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(() => readWaiting().length);
  /** Goes up when another device changed a page, so an open editor shows the new words instead of overwriting them */
  const [revisions, setRevisions] = useState<Record<string, number>>({});

  const session = useRef<VaultKey | null>(null);
  const latest = useRef<PrivateData>(emptyData);
  const dirty = useRef(false);
  const timer = useRef<number>();
  const unsaved = useRef(false);
  unsaved.current = data !== null && saveState !== 'saved';
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const sync = useRef<OnlineSync | null>(null);
  const token = useRef('');
  const sendTimer = useRef<number>();
  const online = useRef<OnlineState>('off');
  const showOnline = useCallback((state: OnlineState) => {
    online.current = state;
    setOnlineState(state);
  }, []);

  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    window.clearTimeout(sendTimer.current);
    sync.current?.stop();
    sync.current = null;
    token.current = '';
    session.current = null;
    latest.current = emptyData;
    dirty.current = false;
    setSaveState('saved');
    showOnline('off');
    setRevisions({});
    setData(null);
  }, [showOnline]);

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

  const change = useCallback((content: PrivateData) => {
    latest.current = content;
    dirty.current = true;
    setData(content);
    setSaveState('saving');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, SAVE_DELAY);
  }, [flush]);

  const sendSoon = useCallback(() => {
    if (!sync.current) return;
    if (online.current === 'synced' || online.current === 'pictures-missing') showOnline('sending'); // not true any more
    window.clearTimeout(sendTimer.current);
    sendTimer.current = window.setTimeout(() => sync.current?.run(), SEND_DELAY);
  }, [showOnline]);

  const update = useCallback((make: (current: PrivateData) => PrivateData) => {
    if (!session.current) return;
    change(make(latest.current));
    sendSoon();
  }, [change, sendSoon]);

  const connect = (key: VaultKey, { token: access, version, base }: Online) => {
    sync.current?.stop();
    token.current = access;
    showOnline('sending');
    let shared: Shared | null = null;
    const engine: OnlineSync = new OnlineSync(key, access, version, base, {
      content: () => latest.current,
      apply: (merged) => {
        if (sync.current !== engine) return;
        const before = latest.current.journal;
        setRevisions((current) => {
          const next = { ...current };
          merged.journal.forEach((entry) => {
            const old = before.find((item) => item.id === entry.id);
            if (old && !same([old.doc, old.text], [entry.doc, entry.text])) next[entry.id] = (next[entry.id] || 0) + 1;
          });
          return next;
        });
        change(merged);
      },
      onShared: (newVersion, file) => {
        if (sync.current !== engine) return;
        const next = { version: newVersion, file, localIv: '' };
        // Words that are shared but not stored here would look deleted the next time
        flush().then((stored) => {
          if (!stored || sync.current !== engine) return;
          shared = next;
          writeShared(shared);
        });
      },
      onCopied: setCopiedAt,
      onState: (state) => {
        if (sync.current !== engine) return;
        showOnline(state);
        if (state !== 'synced' && state !== 'pictures-missing') return;
        const content = latest.current;
        flush().then((stored) => {
          // Now this browser holds nothing that is not online
          if (!stored || sync.current !== engine || latest.current !== content || !shared) return;
          const local = readStored();
          if (local && local.iv !== shared.localIv) {
            shared = { ...shared, localIv: local.iv };
            writeShared(shared);
          }
        });
      },
    });
    sync.current = engine;
    engine.run();
  };

  const start = (key: VaultKey, content: PrivateData, access?: Online) => {
    session.current = key;
    latest.current = content;
    dirty.current = false;
    setExists(true);
    setSaveState('saved');
    setData(content);
    setWaiting(readWaiting().length);
    try { localStorage.setItem(ACTIVE_KEY, newId()); } catch { /* storage is full: saving reports it */ }
    // Tidying up can wait until next time, and pictures of a waiting space must stay
    if (!readWaiting().length) pruneImages(picturesIn(content.journal)).catch(() => undefined);
    if (access) {
      if (!content.copyCode) change({ ...content, copyCode: `${newId()}${newId()}` });
      connect(key, access);
    }
  };

  /** Stays open when the last changes could not be saved, so nothing is lost silently */
  const lock = useCallback(async () => {
    const waitForOnline = sync.current && online.current !== 'synced' && online.current !== 'other-password';
    if (waitForOnline || (sync.current && dirty.current)) {
      await Promise.race([sync.current!.run(), new Promise((done) => { window.setTimeout(done, LAST_CHANCE); })]);
    }
    while (dirty.current) {
      if (!(await flush())) return;
    }
    await queue.current;
    close();
  }, [flush, close]);

  /** What the lock screen needs to know: is there a space online that this browser has not seen yet? */
  const look = useCallback(async (): Promise<'none' | 'stored' | 'unreachable'> => {
    if (!hasOnlineSpace()) return 'none';
    try {
      return (await spaceInfo()) ? 'stored' : 'none';
    } catch {
      return 'unreachable';
    }
  }, []);

  const create = async (password: string) => {
    if (await look() === 'stored') throw new WrongPassword(); // made on another device a moment ago
    const key = await createKey(password);
    store(await seal(key, emptyData));
    // Ask the browser not to clear this storage when the disk is full
    navigator.storage?.persist?.().catch(() => undefined);
    start(key, emptyData, hasOnlineSpace() ? { token: await accessToken(password, key), version: 0, base: null } : undefined);
  };

  /** Opens the online space and brings in what this browser had. Null when this password does not open it. */
  const openOnline = async (password: string, info: SpaceInfo) => {
    const access = await accessToken(password, info);
    const loaded = await loadSpace(access).catch((problem) => {
      if (problem instanceof NotAllowed) return null;
      throw problem;
    });
    if (!loaded) return null;
    const { key, content } = await unlock(loaded.file, password);
    const theirs = readData(content);
    const local = readStored();
    const shared = readShared();
    let merged = theirs;
    if (local) {
      const mine = await unseal(local, key)
        .catch(() => unlock(local, password).then((opened) => opened.content))
        .catch(() => null);
      if (mine) {
        const base = shared && await unseal(shared.file, key).catch(() => null);
        merged = await joinSpaces(base ? readData(base) : null, readData(mine), theirs);
      } else if (shared?.localIv !== local.iv) {
        writeWaiting([...readWaiting(), local]); // must work before the local file is replaced
      }
    }
    const file = await seal(key, merged);
    store(file);
    writeShared({ version: loaded.version, file: loaded.file, localIv: same(merged, theirs) ? file.iv : '' });
    setCopiedAt(loaded.copiedAt);
    return { key, content: merged, access: { token: access, version: loaded.version, base: theirs } };
  };

  const open = async (password: string) => {
    let info: SpaceInfo | null = null;
    let unreachable = false;
    if (hasOnlineSpace()) {
      try {
        info = await spaceInfo();
        const opened = info && await openOnline(password, info);
        if (opened) { start(opened.key, opened.content, opened.access); return; }
      } catch (problem) {
        if (!(problem instanceof Unreachable)) throw problem;
        unreachable = true;
      }
    }
    // Without a connection, or with a password that only this browser knows
    const file = readStored();
    if (!file) {
      if (unreachable) throw new Unreachable();
      if (info) throw new WrongPassword();
      throw new Error('The saved data is damaged');
    }
    const { key, content } = await unlock(file, password);
    if (!hasOnlineSpace()) { start(key, readData(content)); return; }
    const shared = readShared();
    const base = shared && await unseal(shared.file, key).catch(() => null);
    start(key, readData(content), {
      token: await accessToken(password, file),
      version: base ? shared!.version : 0,
      base: base ? readData(base) : null,
    });
  };

  /** Replaces what is in this browser, but only once the backup has really been opened */
  const restore = async ({ vault, images }: Backup, password: string) => {
    const { key, content } = await unlock(vault, password);
    if (images.length) await importImages(images);
    store(vault);
    localStorage.removeItem(SHARED_KEY);
    start(key, readData(content), hasOnlineSpace() ? { token: await accessToken(password, vault), version: 0, base: null } : undefined);
  };

  /** Adds everything from another space to the open one. Nothing that is here now is replaced. */
  const add = async ({ vault, images }: Backup, password: string) => {
    const current = session.current;
    const { content } = await unlock(vault, password);
    const theirs = readData(content);
    if (images.length) await importImages(images);
    if (!current || session.current !== current) throw new Error('Locked');
    if (theirs.pictureKey && latest.current.pictureKey && theirs.pictureKey !== latest.current.pictureKey) {
      await rekeyImages(theirs.pictureKey, latest.current.pictureKey);
      if (session.current !== current) throw new Error('Locked');
    }
    const { pictureKey, copyCode } = latest.current;
    update((mine) => ({ ...mergeSpaces(null, mine, theirs), pictureKey: pictureKey || theirs.pictureKey, copyCode: copyCode || theirs.copyCode }));
    if (!(await flush())) throw new Error('Not saved');
  };

  /** Adds the spaces that another password locks. Resolves to how many are still waiting. */
  const addWaiting = async (password: string) => {
    const left: VaultFile[] = [];
    for (const vault of readWaiting()) {
      try {
        await add({ vault, images: [] }, password);
      } catch (problem) {
        if (!(problem instanceof WrongPassword)) throw problem;
        left.push(vault);
      }
    }
    writeWaiting(left);
    setWaiting(left.length);
    return left.length;
  };

  const changePassword = async (current: string, next: string) => {
    const previous = session.current;
    if (!(await flush())) throw new Error('Not saved');
    const file = readStored();
    if (!file) throw new Error('The saved data is damaged');
    await unlock(file, current);
    const key = await createKey(next);
    const stillOpen = () => { if (!previous || session.current !== previous) throw new Error('Locked'); };
    let access: Online | undefined;
    const engine = sync.current;
    if (engine) {
      const nextToken = await accessToken(next, key);
      await engine.run();
      stillOpen();
      if (online.current !== 'synced' && online.current !== 'pictures-missing') throw new Unreachable();
      engine.stop();
      await flush();
      stillOpen();
      const oldToken = token.current;
      const content = latest.current;
      const localIv = dirty.current ? '' : readStored()?.iv || '';
      const reconnect = () => connect(previous!, { token: oldToken, version: engine.version, base: null });
      try {
        const sealed = await seal(key, content);
        const version = await saveSpace(oldToken, engine.version, sealed, content.copyCode, nextToken).catch(async (problem) => {
          if (!(problem instanceof Unreachable)) throw problem;
          // Perhaps only the answer got lost
          const loaded = await loadSpace(nextToken).catch((next) => {
            if (next instanceof NotAllowed) throw problem;
            throw new Unconfirmed();
          });
          return loaded.version;
        });
        if (version === null) throw new Unreachable();
        access = { token: nextToken, version, base: content };
        writeShared({ version, file: sealed, localIv });
      } catch (problem) {
        if (session.current === previous) reconnect();
        throw problem;
      }
    }
    // Locked while the new key was being made: the content is gone from memory, so saving now would erase it
    stillOpen();
    session.current = key;
    dirty.current = true;
    if (!(await flush())) {
      if (!access) session.current = previous; // online already has the new password, so that one stays
      throw new Error('Not saved');
    }
    if (access && session.current === key) connect(key, access);
  };

  /** Clears this browser only. An online space stays where it is. */
  const erase = () => {
    [STORAGE_KEY, SHARED_KEY, WAITING_KEY].forEach((name) => localStorage.removeItem(name));
    clearImages().catch(() => undefined);
    close();
    setWaiting(0);
    setExists(false);
  };

  /** Makes sure a picture is in this browser, fetching it when another device added it */
  const fetchImage = useCallback(async (id: string) => {
    if ((await exportImages([id])).length) return true;
    if (!token.current) return false;
    const image = await loadImageOnline(token.current, id);
    if (image) await importImages([image]);
    return Boolean(image);
  }, []);

  /** The encrypted file, with every change up to now and the pictures in use */
  const backup = async (): Promise<{ text: string; missing: number } | null> => {
    if (!(await flush())) return null;
    const vault = readStored();
    const ids = Array.from(new Set(picturesIn(latest.current.journal)));
    for (const id of ids) await fetchImage(id).catch(() => false);
    const images = await exportImages(ids);
    return vault && { text: JSON.stringify({ ...vault, images }), missing: ids.length - images.length };
  };

  /** Stores an encrypted copy and returns its id */
  const addImage = useCallback(async (file: Blob) => {
    const image = await shrinkImage(file);
    if (!session.current) throw new Error('Locked');
    if (!latest.current.pictureKey) update((current) => ({ ...current, pictureKey: newPictureKey() }));
    const id = newId();
    const { pictureKey } = latest.current;
    await saveImage(id, image, pictureKey);
    // The key changed meanwhile because another device had made its own first
    if (latest.current.pictureKey && latest.current.pictureKey !== pictureKey) await saveImage(id, image, latest.current.pictureKey);
    return id;
  }, [update]);

  const loadImage = useCallback(async (id: string) => {
    if (!latest.current.pictureKey || !(await fetchImage(id))) return null;
    try {
      return await readImage(id, latest.current.pictureKey);
    } catch (problem) {
      // Encrypted with an older key here; the online one may be newer
      const image = token.current && await loadImageOnline(token.current, id);
      if (!image) throw problem;
      await importImages([image]);
      return readImage(id, latest.current.pictureKey);
    }
  }, [fetchImage]);

  const getCopyLine = () => copyLine(latest.current.copyCode);

  useEffect(() => {
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush();
      sync.current?.run();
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
    const lookAgain = () => { if (document.visibilityState !== 'hidden') sync.current?.run(); };
    const looking = window.setInterval(lookAgain, LOOK_AGAIN);
    window.addEventListener('online', lookAgain);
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
      window.clearInterval(looking);
      window.removeEventListener('online', lookAgain);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pointerdown', used);
      window.removeEventListener('keydown', used);
    };
  }, [isOpen, lock]);

  return {
    exists, data, saveState, onlineState, copiedAt, waiting, revisions,
    look, create, open, restore, add, addWaiting, update, lock, changePassword, erase, backup, addImage, loadImage, getCopyLine,
  };
}

export type PrivateSpace = ReturnType<typeof usePrivateSpace>;
