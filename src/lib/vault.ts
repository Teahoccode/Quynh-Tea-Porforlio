/*
 * Encryption for the private space. The password never leaves the browser and is never stored:
 * it is stretched into an AES-256 key (PBKDF2), and only encrypted text is written to disk.
 * There is no way to recover the content without the password.
 */
export interface VaultFile {
  version: 1;
  iterations: number;
  salt: string;
  iv: string;
  data: string;
}

/** Everything needed to save again without asking for the password. Kept in memory only. */
export interface VaultKey {
  key: CryptoKey;
  salt: string;
  iterations: number;
}

export class WrongPassword extends Error {}

const ITERATIONS = 600000;
const MAX_ITERATIONS = 5000000;

export const toBase64 = (bytes: Uint8Array) => {
  let text = '';
  bytes.forEach((byte) => { text += String.fromCharCode(byte); });
  return btoa(text);
};
export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
const randomBytes = (length: number) => crypto.getRandomValues(new Uint8Array(length));

/** Browsers offer encryption only on https:// and localhost */
export const canEncrypt = () => typeof crypto !== 'undefined' && Boolean(crypto.subtle);

async function deriveKey(password: string, salt: string, iterations: number): Promise<VaultKey> {
  // The same Vietnamese letters can be typed as different bytes on different keyboards; NFKC makes them equal.
  const secret = new TextEncoder().encode(password.normalize('NFKC'));
  const base = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  return { key, salt, iterations };
}

export const createKey = (password: string) => deriveKey(password, toBase64(randomBytes(16)), ITERATIONS);

/**
 * What the online space asks for instead of the password. It is made with a different salt than the key,
 * so whoever sees it still cannot read anything.
 */
export async function accessToken(password: string, { salt, iterations }: Pick<VaultFile, 'salt' | 'iterations'>) {
  const encode = (text: string) => new TextEncoder().encode(text);
  const base = await crypto.subtle.importKey('raw', encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encode(`online access ${salt}`), iterations }, base, 256);
  return toBase64(new Uint8Array(bits));
}

export async function seal({ key, salt, iterations }: VaultKey, content: unknown): Promise<VaultFile> {
  const iv = randomBytes(12); // must be new for every save
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(content)));
  return { version: 1, iterations, salt, iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
}

export async function unseal(file: VaultFile, { key }: VaultKey): Promise<unknown> {
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(file.iv) }, key, fromBase64(file.data));
  } catch {
    throw new WrongPassword();
  }
  return JSON.parse(new TextDecoder().decode(plain));
}

export async function unlock(file: VaultFile, password: string) {
  const key = await deriveKey(password, file.salt, file.iterations);
  return { key, content: await unseal(file, key) };
}

/** Pictures have their own random key, so changing the password does not mean encrypting every picture again */
export const newPictureKey = () => toBase64(randomBytes(32));
const readPictureKey = (key: string) => crypto.subtle.importKey('raw', fromBase64(key), 'AES-GCM', false, ['encrypt', 'decrypt']);

export async function sealBytes(key: string, bytes: ArrayBuffer) {
  const iv = randomBytes(12);
  return { iv, data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await readPictureKey(key), bytes) };
}

export const unsealBytes = async (key: string, iv: Uint8Array, data: ArrayBuffer): Promise<ArrayBuffer> => (
  crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await readPictureKey(key), data)
);

/** Reads a saved vault; null when the text is something else */
export function parseVault(text: string): VaultFile | null {
  try {
    const { version, iterations, salt, iv, data } = JSON.parse(text);
    const file = { version, iterations, salt, iv, data };
    const valid = file.version === 1
      && Number.isInteger(file.iterations) && file.iterations > 0 && file.iterations <= MAX_ITERATIONS
      && [file.salt, file.iv, file.data].every((part) => typeof part === 'string' && part && fromBase64(part));
    return valid ? file : null;
  } catch {
    return null;
  }
}
