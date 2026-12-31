import { picturesIn, PrivateData, readData } from '../data/private-space';
import { exportImages, readImage, rekeyImages } from './image-store';
import { mergeSpaces, same } from './merge-space';
import { loadSpace, NotAllowed, onlineImages, saveImageOnline, saveSpace, spaceInfo } from './online-space';
import { seal, unseal, VaultFile, VaultKey } from './vault';

export type OnlineState = 'off' | 'sending' | 'synced' | 'offline' | 'other-password' | 'pictures-missing';

interface Host {
  content: () => PrivateData;
  /** Shows and stores what came from another device */
  apply: (merged: PrivateData) => void;
  onState: (state: OnlineState) => void;
  /** Both sides now have this content in common */
  onShared: (version: number, file: VaultFile) => void;
  onCopied: (at: string | null) => void;
}

/** Joins two versions; pictures made with my key are first re-encrypted with theirs */
export async function joinSpaces(base: PrivateData | null, mine: PrivateData, theirs: PrivateData) {
  if (mine.pictureKey && theirs.pictureKey && mine.pictureKey !== theirs.pictureKey) {
    await rekeyImages(mine.pictureKey, theirs.pictureKey);
  }
  return mergeSpaces(base, mine, theirs);
}

/** Keeps one unlocked space equal to its online copy. One run at a time; `run` during a run starts another one after it. */
export class OnlineSync {
  private running: Promise<void> | null = null;

  private again = false;

  private stopped = false;

  /** Pictures online, as id and iv */
  private uploaded: Set<string> | null = null;

  /** The answer to a save can get lost. This tells my own save from one of another device. */
  private lastSent: { iv: string; content: PrivateData } | null = null;

  constructor(
    private key: VaultKey,
    private token: string,
    public version: number,
    private base: PrivateData | null,
    private host: Host,
  ) {}

  stop() { this.stopped = true; }

  run(): Promise<void> {
    if (this.stopped) return Promise.resolve();
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.exchange()
      .catch((problem) => { if (!this.stopped) this.host.onState(problem instanceof NotAllowed ? 'other-password' : 'offline'); })
      .then(() => {
        this.running = null;
        if (!this.again) return undefined;
        this.again = false;
        return this.run();
      });
    return this.running;
  }

  private async exchange() {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const info = await spaceInfo();
      if (this.stopped) return;
      if (info && info.version !== this.version) await this.receive();
      if (this.stopped) return;

      const content = this.host.content();
      if (info && this.base && same(content, this.base)) {
        const complete = await this.sendPictures(content);
        if (this.stopped) return;
        if (!same(this.host.content(), content)) continue;
        this.host.onState(complete ? 'synced' : 'pictures-missing');
        return;
      }
      this.host.onState('sending');
      // An empty online space accepts pictures only after the first save, so then they go in the next round
      const allPictures = info ? await this.sendPictures(content) : false;
      const file = await seal(this.key, content);
      if (this.stopped) return;
      this.lastSent = { iv: file.iv, content };
      const version = await saveSpace(this.token, this.version, file, content.copyCode);
      if (version !== null) {
        this.version = version;
        this.base = content;
        if (this.stopped) return;
        this.host.onShared(version, file);
        if (info && same(this.host.content(), content)) {
          this.host.onState(allPictures ? 'synced' : 'pictures-missing');
          return;
        }
      }
      // Another device saved first, or something was written meanwhile: go round again
    }
    this.host.onState('offline');
  }

  private async receive() {
    const { version, file, copiedAt } = await loadSpace(this.token);
    const theirs = readData(await unseal(file, this.key));
    if (this.stopped) return;
    const before = this.host.content();
    const newPictureKey = before.pictureKey && theirs.pictureKey && before.pictureKey !== theirs.pictureKey;
    if (newPictureKey) await rekeyImages(before.pictureKey, theirs.pictureKey);
    if (this.stopped) return;
    this.uploaded = null;
    // Read again: something may have been typed while the pictures were converted
    const mine = this.host.content();
    const merged = mergeSpaces(this.lastSent?.iv === file.iv ? this.lastSent.content : this.base, mine, theirs);
    this.version = version;
    this.base = theirs;
    this.host.onCopied(copiedAt);
    if (!same(merged, mine)) this.host.apply(merged);
    this.host.onShared(version, file); // last: it must never be stored before the words themselves
    if (newPictureKey) await rekeyImages(before.pictureKey, theirs.pictureKey); // one added in the meantime
  }

  /** False when a picture could not be sent. The words are sent anyway. */
  private async sendPictures(content: PrivateData) {
    const used = Array.from(new Set(picturesIn(content.journal)));
    if (!used.length) return true;
    if (!this.uploaded) this.uploaded = new Set((await onlineImages(this.token)).map(({ id, iv }) => `${id} ${iv}`));
    let complete = true;
    for (const id of used) {
      if (this.stopped) return false;
      const [image] = await exportImages([id]);
      const known = !image || this.uploaded.has(`${id} ${image.iv}`);
      // One that the current key cannot open must not replace a good one
      if (!known && await readImage(id, content.pictureKey).catch(() => null)) {
        try {
          await saveImageOnline(this.token, image);
          this.uploaded.add(`${id} ${image.iv}`);
        } catch (problem) {
          if (problem instanceof NotAllowed) throw problem;
          complete = false;
        }
      }
    }
    return complete;
  }
}
