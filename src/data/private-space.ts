/* Shape of the private space. The content itself is written on the site and is never part of this code. */
import type { JSONContent } from '@tiptap/core';

/** `doc` is the formatted page; `text` is its plain text, used for the list. Pages from the first version have only `text`. */
export interface Entry { id: string; date: string; title: string; text: string; doc?: JSONContent }
export interface Task { id: string; text: string; due: string; done: boolean }
export interface Wish { id: string; text: string; doneOn: string }
/** Something the owner did and is proud of */
export interface Win { id: string; text: string; date: string }
export interface SpecialDay { id: string; name: string; date: string; yearly: boolean }
export type MoodId = 'happy' | 'calm' | 'loved' | 'low' | 'rough';

export interface PrivateData {
  journal: Entry[];
  tasks: Task[];
  wishes: Wish[];
  wins: Win[];
  specialDays: SpecialDay[];
  /** One mood per day, by YYYY-MM-DD */
  moods: Record<string, MoodId>;
  /** Day of the last downloaded backup */
  backupOn: string;
  /** Key of the encrypted pictures, made with the first picture */
  pictureKey: string;
  /** Lets the copy on the owner's computer read the encrypted online space */
  copyCode: string;
}

export type ListName = 'journal' | 'tasks' | 'wishes' | 'wins' | 'specialDays';

export const emptyData: PrivateData = {
  journal: [], tasks: [], wishes: [], wins: [], specialDays: [], moods: {}, backupOn: '', pictureKey: '', copyCode: '',
};

export const readData = (content: unknown): PrivateData => ({ ...emptyData, ...(content as Partial<PrivateData>) });

export const pageOf = ({ doc, text }: Entry): JSONContent => doc || {
  type: 'doc',
  content: text.split('\n').map((line) => ({ type: 'paragraph', content: line ? [{ type: 'text', text: line }] : [] })),
};

/** Ids of all pictures used in these pages */
export const picturesIn = (entries: Entry[]): string[] => {
  const ids: string[] = [];
  const visit = (node: JSONContent) => {
    if (node.type === 'picture' && node.attrs?.id) ids.push(node.attrs.id);
    node.content?.forEach(visit);
  };
  entries.forEach((entry) => entry.doc && visit(entry.doc));
  return ids;
};

export const newId = () => crypto.randomUUID();

/** Today as YYYY-MM-DD in the visitor's own time zone */
export const today = () => {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const showDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};
