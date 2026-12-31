import { onlineSpace } from '../data/online-space';
import { BackupImage } from './image-store';
import { VaultFile } from './vault';

/* Talks to the functions in supabase/private-space.sql. Everything sent is already encrypted. */

/** The password (or the token made from it) is not the one of the online space */
export class NotAllowed extends Error {}
/** No connection, or the service does not answer */
export class Unreachable extends Error {}
/** The service answered that this cannot be stored */
export class Refused extends Error {}

const TIMEOUT = 25000;

export const hasOnlineSpace = () => Boolean(onlineSpace.url && onlineSpace.key);

async function call<T>(name: string, args: object = {}, timeout = TIMEOUT): Promise<T> {
  const control = new AbortController();
  const timer = window.setTimeout(() => control.abort(), timeout);
  let response: Response;
  let text: string;
  try {
    response = await fetch(`${onlineSpace.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: onlineSpace.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: control.signal,
    });
    text = await response.text();
  } catch {
    throw new Unreachable();
  } finally {
    window.clearTimeout(timer);
  }
  if (response.status === 403) throw new NotAllowed();
  if (response.status === 400 || response.status === 413) throw new Refused();
  if (!response.ok) throw new Unreachable();
  return text ? JSON.parse(text) : null;
}

export interface SpaceInfo { version: number; salt: string; iterations: number }
export interface LoadedSpace { version: number; file: VaultFile; copiedAt: string | null }

/** Null while nothing has been stored online */
export const spaceInfo = () => call<SpaceInfo | null>('space_info', {}, 10000);
export const loadSpace = (token: string) => call<LoadedSpace>('space_load', { p_token: token });

/** The new version, or null when another device saved first */
export const saveSpace = (token: string, version: number, file: VaultFile, copyCode: string, newToken?: string) => (
  call<number | null>('space_save', { p_token: token, p_version: version, p_file: file, p_copy_code: copyCode, p_new_token: newToken ?? null })
);

export const onlineImages = (token: string) => call<{ id: string; iv: string }[]>('space_image_list', { p_token: token });
export const loadImageOnline = (token: string, id: string) => call<BackupImage | null>('space_image_get', { p_token: token, p_id: id });
export const saveImageOnline = (token: string, { id, type, iv, data }: BackupImage) => (
  call<null>('space_image_put', { p_token: token, p_id: id, p_type: type, p_iv: iv, p_data: data }, 90000)
);

/** One line for tools/keep-copy.mjs. It can read the encrypted space and change nothing. */
export const copyLine = (code: string) => btoa(JSON.stringify({ ...onlineSpace, code }));
