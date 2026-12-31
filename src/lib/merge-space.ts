import { emptyData, Entry, newId, PrivateData } from '../data/private-space';

/*
 * Brings two versions of the private space together. `base` is the last version both sides had in common,
 * which tells a new item from one that was deleted on the other side. Nothing that was written is dropped:
 * a journal page changed on both sides is kept twice.
 */
interface Item { id: string }
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Field by field: the side that changed a field wins, and mine wins when both did */
function mergeFields<T extends object>(base: T | undefined, mine: T, theirs: T): T {
  const merged = { ...theirs, ...mine };
  (Object.keys(merged) as (keyof T)[]).forEach((field) => {
    if (base && same(mine[field], base[field])) merged[field] = theirs[field];
    if (merged[field] === undefined) delete merged[field];
  });
  return merged;
}

const writing = ({ text, doc }: Entry) => ({ text, doc });

/** The words of a page belong together, so they are never mixed from two sides */
function mergeEntry(base: Entry | undefined, mine: Entry, theirs: Entry): Entry[] {
  const merged = mergeFields(base, mine, theirs);
  const withWriting = (from: Entry): Entry => {
    const page: Entry = { ...merged, text: from.text };
    if (from.doc) page.doc = from.doc; else delete page.doc;
    return page;
  };
  if (same(writing(mine), writing(theirs)) || (base && same(writing(theirs), writing(base)))) return [withWriting(mine)];
  if (base && same(writing(mine), writing(base))) return [withWriting(theirs)];
  return [withWriting(mine), { ...theirs, id: newId(), title: `${theirs.title || 'Untitled'} (from another device)` }];
}

function mergeList<T extends Item>(base: T[], mine: T[], theirs: T[], both: (b: T | undefined, m: T, t: T) => T[]): T[] {
  const find = (list: T[], id: string) => list.find((item) => item.id === id);
  const kept: T[] = [];
  mine.forEach((m) => {
    const b = find(base, m.id);
    const t = find(theirs, m.id);
    if (t) kept.push(...(same(m, t) ? [m] : both(b, m, t)));
    else if (!b || !same(m, b)) kept.push(m); // new here, or changed here after it was deleted there
  });
  const added = theirs.filter((t) => {
    if (find(mine, t.id)) return false;
    const b = find(base, t.id);
    return !b || !same(t, b);
  });
  return [...added, ...kept];
}

export function mergeSpaces(base: PrivateData | null, mine: PrivateData, theirs: PrivateData): PrivateData {
  const from = base || emptyData;
  const oneItem = <T extends Item>(b: T | undefined, m: T, t: T) => [mergeFields(b, m, t)];
  const moods = mergeFields(from.moods, mine.moods, theirs.moods);
  Object.keys(from.moods).forEach((day) => {
    // A mood that one side cleared stays cleared, unless the other side changed it
    if (!mine.moods[day] && same(theirs.moods[day], from.moods[day])) delete moods[day];
  });
  return {
    ...theirs,
    ...mine,
    journal: mergeList(from.journal, mine.journal, theirs.journal, mergeEntry),
    tasks: mergeList(from.tasks, mine.tasks, theirs.tasks, oneItem),
    wishes: mergeList(from.wishes, mine.wishes, theirs.wishes, oneItem),
    wins: mergeList(from.wins, mine.wins, theirs.wins, oneItem),
    specialDays: mergeList(from.specialDays, mine.specialDays, theirs.specialDays, oneItem),
    moods,
    backupOn: mine.backupOn > theirs.backupOn ? mine.backupOn : theirs.backupOn,
    pictureKey: theirs.pictureKey || mine.pictureKey,
    copyCode: theirs.copyCode || mine.copyCode,
  };
}
