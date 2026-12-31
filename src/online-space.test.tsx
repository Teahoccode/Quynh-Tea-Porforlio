import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { webcrypto } from 'crypto';
import { TextDecoder, TextEncoder } from 'util';
import App from './App';
import { emptyData, Entry, PrivateData } from './data/private-space';
import { onlineSpace } from './data/online-space';
import { mergeSpaces } from './lib/merge-space';
import { accessToken, createKey, seal, unlock, VaultFile } from './lib/vault';
import { SHARED_KEY, STORAGE_KEY, WAITING_KEY } from './hooks/usePrivateSpace';

const PASSWORD = 'mật khẩu của mình';
const OTHER = 'a completely different one';

/** The same rules as supabase/private-space.sql, without pictures */
const server = { version: 0, file: null as VaultFile | null, token: '', down: false, loseAnswer: false };
const answer = (status: number, body: unknown) => ({ status, ok: status < 400, text: async () => (body === null ? 'null' : JSON.stringify(body)) });
const fakeFetch = async (url: string, { body }: { body: string }) => {
  if (server.down) throw new TypeError('no connection');
  const args = JSON.parse(body);
  const name = url.split('/').pop();
  if (name === 'space_info') return answer(200, server.file && { version: server.version, salt: server.file.salt, iterations: server.file.iterations });
  if (name !== 'space_save' || server.file) {
    if (args.p_token !== server.token) return answer(403, {});
  }
  if (name === 'space_load') return answer(200, { version: server.version, file: server.file, copiedAt: null });
  if (name === 'space_image_list') return answer(200, []);
  if (server.file && args.p_version !== server.version) return answer(200, null);
  Object.assign(server, { version: server.version + 1, file: args.p_file, token: args.p_new_token || args.p_token });
  if (server.loseAnswer) { server.loseAnswer = false; throw new TypeError('connection lost'); }
  return answer(200, server.version);
};
const putOnline = async (password: string, content: PrivateData) => {
  const key = await createKey(password);
  Object.assign(server, { version: server.version + 1, file: await seal(key, content), token: await accessToken(password, key) });
};
const online = async (password = PASSWORD) => (await unlock(server.file!, password)).content as PrivateData;

beforeAll(() => {
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
  Object.assign(global, { TextEncoder, TextDecoder, fetch: fakeFetch });
  Object.assign(onlineSpace, { url: 'https://example.test', key: 'public' });
});
beforeEach(() => {
  window.scrollTo = jest.fn();
  localStorage.clear();
  Object.assign(server, { version: 0, file: null, token: '', down: false, loseAnswer: false });
  window.location.hash = '#/private';
});

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const slow = { timeout: 8000 };
const unlockWith = async (password: string) => {
  await screen.findByRole('button', { name: 'Unlock' }, slow);
  type('Password', password);
  press('Unlock');
};
const addTask = (text: string) => {
  press('To do');
  type('New task', text);
  press('Add');
};
const page = (id: string, text: string, date = '2026-12-01'): Entry => ({ id, date, title: id, text });
const task = (id: string, text = id) => ({ ...emptyData, tasks: [{ id, text, done: false, due: '' }] });
jest.setTimeout(30000);

test('merging keeps new writing from both sides and respects deletions', () => {
  const base = { ...emptyData, journal: [page('a', '1'), page('b', '1'), page('c', '1')], moods: { '2026-01-01': 'calm', '2026-01-02': 'calm' } as const };
  const mine: PrivateData = { ...base, journal: [page('new-here', 'x'), page('a', 'mine'), page('b', '1')], moods: { '2026-01-02': 'happy' } };
  const theirs: PrivateData = { ...base, journal: [page('new-there', 'y'), page('b', 'theirs'), page('c', '1')], moods: { ...base.moods, '2026-01-03': 'rough' } };
  const merged = mergeSpaces(base, mine, theirs);
  const words = Object.fromEntries(merged.journal.map((entry) => [entry.id, entry.text]));
  // a: deleted there but changed here, so it stays. c: deleted here and untouched there, so it goes.
  expect(words).toEqual({ 'new-here': 'x', 'new-there': 'y', a: 'mine', b: 'theirs' });
  expect(merged.moods).toEqual({ '2026-01-02': 'happy', '2026-01-03': 'rough' });
});

test('a page changed on both sides is kept twice', () => {
  const base = { ...emptyData, journal: [page('a', '1')] };
  const merged = mergeSpaces(base, { ...base, journal: [page('a', 'mine')] }, { ...base, journal: [page('a', 'theirs')] });
  expect(merged.journal.map((entry) => entry.text)).toEqual(['mine', 'theirs']);
  expect(merged.journal[1].title).toMatch(/from another device/);
  expect(mergeSpaces(null, merged, merged).journal).toHaveLength(2);
});

test('a new space goes online encrypted, and opens in an empty browser only with its password', async () => {
  const view = render(<App />);
  await screen.findByLabelText('Password again');
  type('Password', PASSWORD);
  type('Password again', PASSWORD);
  press('Create my space');
  await screen.findByRole('button', { name: 'Lock' }, slow);
  addTask('Written on the first device');
  await waitFor(async () => expect(JSON.stringify(await online())).toContain('Written on the first device'), slow);
  await screen.findByText('Saved online', undefined, slow);
  expect(JSON.stringify(server)).not.toContain('Written');
  view.unmount();
  localStorage.clear();

  render(<App />);
  await unlockWith('not the password');
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Wrong password'), slow);
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  await unlockWith(PASSWORD);
  await screen.findByRole('button', { name: 'Lock' }, slow);
  press('To do');
  expect(screen.getByDisplayValue('Written on the first device')).toBeInTheDocument();
});

test('a diary from before the online space is kept and sent, also next to one that is already online', async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(await seal(await createKey(PASSWORD), task('old', 'Old diary'))));
  await putOnline(PASSWORD, task('there', 'Already online'));
  render(<App />);
  await unlockWith(PASSWORD);
  await waitFor(async () => {
    const text = JSON.stringify(await online());
    expect(text).toContain('Old diary');
    expect(text).toContain('Already online');
  }, slow);
});

test('a diary with another password waits, and is added with that password', async () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(await seal(await createKey(OTHER), task('old', 'Old diary'))));
  await putOnline(PASSWORD, task('there', 'Already online'));
  render(<App />);
  await unlockWith(PASSWORD);
  const field = await screen.findByLabelText('The other password', undefined, slow);
  fireEvent.change(field, { target: { value: 'wrong again' } });
  press('Add to this space');
  await screen.findByText('That password does not open all of it.', undefined, slow);
  fireEvent.change(field, { target: { value: OTHER } });
  press('Add to this space');
  await waitFor(async () => expect(JSON.stringify(await online())).toContain('Old diary'), slow);
  expect(localStorage.getItem(WAITING_KEY)).toBeNull();
});

test('writing without a connection stays here and goes online later, next to what another device wrote', async () => {
  await putOnline(PASSWORD, task('first', 'First'));
  render(<App />);
  await unlockWith(PASSWORD);
  await screen.findByText('Saved online', undefined, slow);
  server.down = true;
  addTask('Written offline');
  await screen.findByText(/goes online when the connection is back/, undefined, slow);
  const { key } = await unlock(server.file!, PASSWORD);
  const before = await online();
  Object.assign(server, { version: server.version + 1, down: false, file: await seal(key, { ...before, tasks: [...before.tasks, { id: 'z', text: 'From the phone', done: false, due: '' }] }) });
  act(() => { window.dispatchEvent(new Event('online')); });
  await screen.findByDisplayValue('From the phone', undefined, slow);
  await waitFor(async () => expect((await online()).tasks.map((item) => item.text).sort()).toEqual(['First', 'From the phone', 'Written offline']), slow);
});

test('an empty browser without a connection offers to try again, not to start a new space', async () => {
  server.down = true;
  render(<App />);
  await screen.findByRole('button', { name: 'Try again' }, slow);
  expect(screen.queryByLabelText('Password again')).not.toBeInTheDocument();
  server.down = false;
  await putOnline(PASSWORD, emptyData);
  press('Try again');
  await screen.findByRole('button', { name: 'Unlock' }, slow);
});

test('a new password counts online too, and changes nothing without a connection', async () => {
  await putOnline(PASSWORD, task('t', 'Keep me'));
  render(<App />);
  await unlockWith(PASSWORD);
  await screen.findByText('Saved online', undefined, slow);
  const change = () => {
    type('Current password', PASSWORD);
    type('New password', OTHER);
    press('Change password');
  };
  server.down = true;
  change();
  await screen.findByText(/was not changed/, undefined, slow);
  expect(JSON.stringify(await online(PASSWORD))).toContain('Keep me');
  server.down = false;
  change();
  await screen.findByText(/Password changed on every device/, undefined, slow);
  expect(JSON.stringify(await online(OTHER))).toContain('Keep me');
  await expect(unlock(JSON.parse(localStorage.getItem(STORAGE_KEY)!), OTHER)).resolves.toBeTruthy();
});

test('what another device wrote is not taken for deleted when this browser could not store it', async () => {
  await putOnline(PASSWORD, task('first', 'First'));
  const view = render(<App />);
  await unlockWith(PASSWORD);
  await screen.findByText('Saved online', undefined, slow);
  const { key } = await unlock(server.file!, PASSWORD);
  const before = await online();
  Object.assign(server, { version: server.version + 1, file: await seal(key, { ...before, tasks: [...before.tasks, { id: 'z', text: 'From the phone', done: false, due: '' }] }) });
  // The browser has room for the small record but not for the space itself
  const real = Storage.prototype.setItem;
  const full = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function set(this: Storage, name: string, value: string) {
    if (name === STORAGE_KEY) throw new Error('full');
    real.call(this, name, value);
  });
  const shared = localStorage.getItem(SHARED_KEY);
  press('To do');
  act(() => { window.dispatchEvent(new Event('online')); });
  await screen.findByDisplayValue('From the phone', undefined, slow);
  await screen.findByText(/Not saved/, undefined, slow);
  expect(localStorage.getItem(SHARED_KEY)).toBe(shared);
  view.unmount(); // the tab is gone
  full.mockRestore();
  render(<App />);
  await unlockWith(PASSWORD);
  await screen.findByText('Saved online', undefined, slow);
  expect(JSON.stringify(await online())).toContain('From the phone');
});

test('locking right after writing still sends it', async () => {
  await putOnline(PASSWORD, emptyData);
  render(<App />);
  await unlockWith(PASSWORD);
  await screen.findByText('Saved online', undefined, slow);
  addTask('Last words');
  await act(async () => { await new Promise((done) => { setTimeout(done, 700); }); }); // stored here, not sent yet
  expect(screen.queryByText('Saved online')).not.toBeInTheDocument();
  press('Lock');
  await screen.findByRole('button', { name: 'Unlock' }, slow);
  expect(JSON.stringify(await online())).toContain('Last words');
});

test('a lost answer neither doubles a page nor hides that the password changed', async () => {
  await putOnline(PASSWORD, { ...emptyData, journal: [page('a', 'text')] });
  render(<App />);
  await unlockWith(PASSWORD);
  await screen.findByText('Saved online', undefined, slow);
  server.loseAnswer = true;
  addTask('One');
  await screen.findByText(/goes online when the connection is back/, undefined, slow);
  addTask('Two');
  await screen.findByText('Saved online', undefined, slow);
  expect((await online()).tasks.map((item) => item.text).sort()).toEqual(['One', 'Two']);
  expect((await online()).journal).toHaveLength(1);
  server.loseAnswer = true;
  type('Current password', PASSWORD);
  type('New password', OTHER);
  press('Change password');
  await screen.findByText(/Password changed on every device/, undefined, slow);
  expect((await online(OTHER)).tasks).toHaveLength(2);
});
