import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { webcrypto } from 'crypto';
import { TextDecoder, TextEncoder } from 'util';
import App from './App';
import { createKey, parseVault, seal, unlock, WrongPassword } from './lib/vault';
import { emptyData, pageOf, picturesIn, readData, today } from './data/private-space';
import { countdown, daysBetween, inYear, keptDays, moonPhase, nextTime, onThisDay, reviewYear, specialOn } from './data/private-year';
import { ACTIVE_KEY, parseBackup, STORAGE_KEY } from './hooks/usePrivateSpace';

const PASSWORD = 'mật khẩu của mình';

beforeAll(() => {
  // jsdom has no encryption of its own
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
  Object.assign(global, { TextEncoder, TextDecoder });
});

beforeEach(() => {
  window.scrollTo = jest.fn();
  localStorage.clear();
  window.location.hash = '#/private';
});

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const createSpace = async () => {
  type('Password', PASSWORD);
  type('Password again', PASSWORD);
  press('Create my space');
  await screen.findByRole('button', { name: 'Lock' });
};

test('a vault opens only with its password', async () => {
  const file = await seal(await createKey(PASSWORD), { secret: 'hello' });
  expect((await unlock(file, PASSWORD)).content).toEqual({ secret: 'hello' });
  expect((await unlock(file, PASSWORD.normalize('NFD'))).content).toEqual({ secret: 'hello' });
  await expect(unlock(file, 'something else')).rejects.toBeInstanceOf(WrongPassword);
  expect(parseVault(JSON.stringify(file))).toEqual(file);
  ['', '{}', 'null', JSON.stringify({ ...file, iterations: 1e12 }), JSON.stringify({ ...file, salt: '%' })]
    .forEach((text) => expect(parseVault(text)).toBeNull());
});

test('a short or mistyped password creates nothing', () => {
  render(<App />);
  type('Password', 'short');
  press('Create my space');
  expect(screen.getByRole('alert')).toHaveTextContent('at least 10 characters');
  type('Password', PASSWORD);
  type('Password again', `${PASSWORD}!`);
  press('Create my space');
  expect(screen.getByRole('alert')).toHaveTextContent('different');
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
});

test('writing is encrypted, locked away and comes back with the password', async () => {
  render(<App />);
  await createSpace();
  press('Write an entry');
  type('Title', 'A secret day');
  await screen.findByRole('textbox', { name: 'Text' });
  press('Lock'); // right after typing: the last words must still be saved
  await screen.findByRole('button', { name: 'Unlock' });
  expect(screen.queryByText('A secret day')).not.toBeInTheDocument();
  expect(localStorage.getItem(STORAGE_KEY)).not.toMatch(/secret/);

  type('Password', 'wrong password');
  press('Unlock');
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Wrong password'));

  type('Password', PASSWORD);
  press('Unlock');
  expect(await screen.findByText('A secret day')).toBeInTheDocument();
});

test('tasks and wishes can be added, finished, deleted and brought back', async () => {
  render(<App />);
  await createSpace();
  press('To do');
  type('New task', 'Call grandma');
  press('Add');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Done: Call grandma' }));
  expect(screen.getByText('0 left')).toBeInTheDocument();
  press('Delete: Call grandma');
  expect(screen.queryByDisplayValue('Call grandma')).not.toBeInTheDocument();
  press('Undo');
  expect(screen.getByDisplayValue('Call grandma')).toBeInTheDocument();

  press('Bucket list');
  type('New wish', 'See the aurora');
  press('Add');
  press('I did it: See the aurora');
  expect(screen.getByText('1 of 1 done')).toBeInTheDocument();
});

test('changes that cannot be stored are reported and stay on screen', async () => {
  render(<App />);
  await createSpace();
  const full = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
  press('Write an entry');
  type('Title', 'Do not lose me');
  press('Lock');
  expect(await screen.findByText(/Not saved/)).toBeInTheDocument();
  expect(screen.getByDisplayValue('Do not lose me')).toBeInTheDocument();
  full.mockRestore();
});

test('the password can be changed', async () => {
  render(<App />);
  await createSpace();
  type('Current password', PASSWORD);
  type('New password', 'a brand new password');
  press('Change password');
  await screen.findByText(/Password changed/, undefined, { timeout: 4000 });
  const file = parseVault(localStorage.getItem(STORAGE_KEY)!)!;
  await expect(unlock(file, PASSWORD)).rejects.toBeInstanceOf(WrongPassword);
  await expect(unlock(file, 'a brand new password')).resolves.toBeTruthy();
});

test('locking while the password is being changed keeps everything', async () => {
  render(<App />);
  await createSpace();
  press('To do');
  type('New task', 'Must survive');
  press('Add');
  type('Current password', PASSWORD);
  type('New password', 'a brand new password');
  press('Change password');
  press('Lock');
  await screen.findByRole('button', { name: 'Unlock' });
  await new Promise((done) => { setTimeout(done, 1500); }); // let the abandoned change finish
  const file = parseVault(localStorage.getItem(STORAGE_KEY)!)!;
  expect(JSON.stringify((await unlock(file, PASSWORD)).content)).toContain('Must survive');
});

test('clearing a task removes it and Undo brings its text back', async () => {
  render(<App />);
  await createSpace();
  press('To do');
  type('New task', 'Water the plants');
  press('Add');
  fireEvent.focus(screen.getByLabelText('Task'));
  type('Task', '');
  fireEvent.blur(screen.getByLabelText('Task'));
  expect(screen.queryByLabelText('Task')).not.toBeInTheDocument();
  press('Undo');
  expect(screen.getByLabelText('Task')).toHaveValue('Water the plants');
});

test('unsaved text survives leaving the page, and another tab locks this one', async () => {
  render(<App />);
  await createSpace();
  const full = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
  press('Write an entry');
  type('Title', 'Still here');
  const goTo = (hash: string) => act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
  goTo('');
  await screen.findByRole('heading', { name: 'Competitions and research' });
  await act(async () => { await new Promise((done) => { setTimeout(done, 100); }); });
  goTo('#/private');
  expect(await screen.findByText('Still here')).toBeInTheDocument();

  full.mockRestore();
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: ACTIVE_KEY, newValue: 'other' })); });
  expect(await screen.findByRole('button', { name: 'Unlock' })).toBeInTheDocument();
  const file = parseVault(localStorage.getItem(STORAGE_KEY)!)!;
  expect(JSON.stringify((await unlock(file, PASSWORD)).content)).toContain('Still here');
});

test('pages from before the editor keep their text, and pictures are found inside a page', () => {
  const old = { id: '1', date: '2026-12-30', title: 'Old', text: 'One\n\nTwo' };
  expect(pageOf(old).content?.map((line) => line.content?.[0]?.text)).toEqual(['One', undefined, 'Two']);
  const doc = { type: 'doc', content: [{ type: 'blockquote', content: [{ type: 'picture', attrs: { id: 'a' } }] }, { type: 'picture', attrs: { id: 'b' } }] };
  expect(picturesIn([old, { ...old, doc }])).toEqual(['a', 'b']);
});

test('a backup is read with or without pictures, and damaged ones are refused', async () => {
  const vault = await seal(await createKey(PASSWORD), {});
  const image = { id: 'a', type: 'image/webp', iv: 'AA==', data: 'AA==' };
  expect(parseBackup(JSON.stringify(vault))).toEqual({ vault, images: [] });
  expect(parseBackup(JSON.stringify({ ...vault, images: [image] }))).toEqual({ vault, images: [image] });
  expect(parseBackup(JSON.stringify({ ...vault, images: [{ id: 'a' }] }))).toBeNull();
});

test('wins, moods and special days are still there after locking', async () => {
  render(<App />);
  await createSpace();
  fireEvent.click(screen.getByRole('button', { name: 'Calm' }));
  press('Wins');
  type('New win', 'Finished my first semester');
  press('Add');
  press('My year');
  press('Add');
  expect(screen.getByRole('alert')).toHaveTextContent('needs a name and a date');
  type('New special day', 'The day we met');
  type('Date of the special day', inYear(today(), Number(today().slice(0, 4)) - 2));
  press('Add');
  press('Lock');
  await screen.findByRole('button', { name: 'Unlock' });
  type('Password', PASSWORD);
  press('Unlock');
  expect(await screen.findByText(/worth writing down/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Calm' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Special day')).toHaveValue('The day we met');
  expect(screen.getByText('Finished my first semester')).toBeInTheDocument();
  press('Journal');
  expect(screen.getByText('The day we met')).toBeInTheDocument();
  press('Calm'); // the same mood again clears it
  expect(screen.getByRole('button', { name: 'Calm' })).toHaveAttribute('aria-pressed', 'false');
});

test('special days come back every year, also on 29 February', () => {
  const day = (date: string, yearly = true) => ({ id: '1', name: 'Day', date, yearly });
  expect(nextTime(day('2024-03-10'), '2026-12-30')).toBe('2027-03-10');
  expect(nextTime(day('2024-12-30'), '2026-12-30')).toBe('2026-12-30');
  expect(nextTime(day('2024-02-29'), '2026-12-30')).toBe('2027-02-28');
  expect(nextTime(day('2024-03-10', false), '2026-12-30')).toBe('2024-03-10');
  expect(nextTime(day('2028-01-01'), '2026-12-30')).toBe('2028-01-01');
  expect([0, 1, 5, -1, -3].map(countdown)).toEqual(['Today', 'Tomorrow', 'In 5 days', 'Yesterday', '3 days ago']);
  expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  const data = { ...emptyData, specialDays: [day('2024-02-29')] };
  expect(specialOn(data, '2027-02-28')).toHaveLength(1);
  expect(specialOn(data, '2028-02-28')).toHaveLength(0);
  expect(specialOn(data, '2023-02-28')).toHaveLength(0);
});

test('memories and the review use only what was written in that year', () => {
  const page = (id: string, date: string) => ({ id, date, title: id, text: 'x' });
  const data = {
    ...emptyData,
    journal: [page('now', '2026-12-30'), page('last', '2025-12-30'), page('older', '2024-12-30'), page('other', '2025-06-01'), { ...page('', '2025-06-02'), text: '' }],
    wins: [{ id: 'w', text: 'Won', date: '2025-12-30' }],
    wishes: [{ id: 'd', text: 'Done', doneOn: '2025-02-03' }, { id: 'n', text: 'Not yet', doneOn: '' }],
    moods: { '2025-01-01': 'calm', '2025-01-02': 'calm', '2025-01-03': 'rough', '2026-01-01': 'happy' } as const,
  };
  const memories = onThisDay(data, '2026-12-30');
  expect(memories.entries.map((entry) => entry.id)).toEqual(['last', 'older']);
  expect(memories.wins.map((win) => win.id)).toEqual(['w']);
  const review = reviewYear(data, '2025');
  expect(review.entries).toHaveLength(2);
  expect([review.wins.length, review.wishes.length, review.moodDays]).toEqual([1, 1, 3]);
  expect(review.topMood).toEqual({ value: 'calm', count: 2 });
  expect(review.months.map((item) => item.month)).toEqual([2, 6, 12]);
});

test('the review claims no favourite when there is a tie, and erased pages do not count', () => {
  const data = {
    ...emptyData,
    journal: [{ id: 'e', date: '2025-05-01', title: '', text: '', doc: { type: 'doc', content: [{ type: 'paragraph' }] } }],
    moods: { '2025-01-01': 'calm', '2025-01-02': 'happy' } as const,
  };
  const review = reviewYear(data, '2025');
  expect(review.topMood).toBeNull();
  expect(review.entries).toHaveLength(0);
});

test('a space saved before these lists existed still opens', () => {
  const old = readData({ journal: [], tasks: [], wishes: [], backupOn: '', pictureKey: '' });
  expect([old.wins, old.specialDays, old.moods]).toEqual([[], [], {}]);
});

test('the window has one star for each day kept this year, and the real moon', () => {
  const data = {
    ...emptyData,
    journal: [{ id: 'a', date: '2026-03-01', title: 'A', text: '' }, { id: 'b', date: '2026-03-02', title: '', text: '' }, { id: 'c', date: '2025-03-01', title: 'C', text: '' }],
    wins: [{ id: 'w', text: 'W', date: '2026-03-01' }, { id: 'x', text: 'Later', date: '2026-12-31' }],
    moods: { '2026-01-05': 'calm' } as const,
  };
  expect(keptDays(data, '2026-12-30')).toEqual([{ day: '2026-01-05', win: false }, { day: '2026-03-01', win: true }]);
  expect(Math.abs(moonPhase('2026-01-03') - 0.5)).toBeLessThan(0.04); // full moon
  const fromNew = moonPhase('2026-02-17'); // new moon
  expect(Math.min(fromNew, 1 - fromNew)).toBeLessThan(0.04);
});

test('marking a mood lights a star right away', async () => {
  render(<App />);
  await createSpace();
  expect(screen.getByRole('img', { name: /with 0 stars/ })).toBeInTheDocument();
  press('Happy');
  expect(screen.getByRole('img', { name: /with 1 star,.*happy/ })).toBeInTheDocument();
});
