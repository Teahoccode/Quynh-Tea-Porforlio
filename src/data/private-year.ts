/* What the private space knows about days and years: moods, special days, memories and the review. Pure functions, no storage. */
import { Entry, MoodId, picturesIn, PrivateData, SpecialDay, Win } from './private-space';

/** Five moods in the five palette colours. The first letter is shown in the year view, so keep the letters different. */
export const moods: { id: MoodId; label: string }[] = [
  { id: 'happy', label: 'Happy' },
  { id: 'calm', label: 'Calm' },
  { id: 'loved', label: 'Loved' },
  { id: 'low', label: 'Down' },
  { id: 'rough', label: 'Rough' },
];

export const moodLabel = (id?: MoodId) => moods.find((mood) => mood.id === id)?.label;

const two = (value: number) => String(value).padStart(2, '0');
const parts = (day: string) => day.split('-').map(Number);

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** The same month and day in another year; 29 February becomes the 28th when that year has none */
export const inYear = (day: string, year: number) => {
  const [, month, date] = parts(day);
  return `${String(year).padStart(4, '0')}-${two(month)}-${two(Math.min(date, daysInMonth(year, month)))}`;
};

export const daysBetween = (from: string, to: string) => {
  const at = (day: string) => {
    const [year, month, date] = parts(day);
    return Date.UTC(year, month - 1, date);
  };
  return Math.round((at(to) - at(from)) / 86400000);
};

/** The next time a special day comes round. A day that happens once keeps its own date, also when it has passed. */
export const nextTime = ({ date, yearly }: SpecialDay, now: string) => {
  if (!yearly || date >= now) return date;
  const thisYear = inYear(date, parts(now)[0]);
  return thisYear >= now ? thisYear : inYear(date, parts(now)[0] + 1);
};

export const countdown = (days: number) => {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
};

export const specialOn = (data: PrivateData, day: string) => data.specialDays.filter(
  (item) => item.date === day || (item.yearly && item.date < day && inYear(item.date, parts(day)[0]) === day),
);

/** Finished wishes count as wins too */
export const allWins = (data: PrivateData): (Win & { wish?: boolean })[] => [
  ...data.wins,
  ...data.wishes.filter((wish) => wish.doneOn).map(({ id, text, doneOn }) => ({ id, text, date: doneOn, wish: true })),
].sort((a, b) => b.date.localeCompare(a.date));

const written = (entry: Entry) => !!(entry.title.trim() || entry.text.trim() || picturesIn([entry]).length);

/** Days of this year with a page, a win or a mood, up to and including `now` */
export const keptDays = (data: PrivateData, now: string) => {
  const kept: Record<string, boolean> = {}; // day -> was there a win
  data.journal.filter(written).forEach(({ date }) => { kept[date] = kept[date] || false; });
  Object.keys(data.moods).forEach((day) => { kept[day] = kept[day] || false; });
  allWins(data).forEach(({ date }) => { kept[date] = true; });
  return Object.keys(kept)
    .filter((day) => day.slice(0, 4) === now.slice(0, 4) && day <= now)
    .sort()
    .map((day) => ({ day, win: kept[day] }));
};

const LUNAR_MONTH = 29.530588853; // days
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

/** 0 is a new moon, 0.5 a full moon */
export const moonPhase = (day: string) => {
  const [year, month, date] = parts(day);
  const age = ((Date.UTC(year, month - 1, date, 12) - NEW_MOON) / 86400000 / LUNAR_MONTH) % 1;
  return (age + 1) % 1;
};

/** Pages and wins from this day in earlier years, newest first */
export const onThisDay = (data: PrivateData, now: string) => {
  const earlier = ({ date }: { date: string }) => date < now && date.slice(4) === now.slice(4) && date.slice(0, 4) !== now.slice(0, 4);
  return {
    entries: data.journal.filter((entry) => earlier(entry) && written(entry)).sort((a, b) => b.date.localeCompare(a.date)),
    wins: allWins(data).filter(earlier),
  };
};

/** The most frequent value, or null when two values share the first place */
const mostOf = (values: string[]) => {
  const counts: Record<string, number> = {};
  values.forEach((value) => { counts[value] = (counts[value] || 0) + 1; });
  const [top, second] = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  return top && counts[top] !== counts[second] ? { value: top, count: counts[top] } : null;
};

export const reviewYear = (data: PrivateData, year: string) => {
  const inside = ({ date }: { date: string }) => date.slice(0, 4) === year;
  const entries = data.journal.filter((entry) => inside(entry) && written(entry)).sort((a, b) => a.date.localeCompare(b.date));
  const wins = allWins(data).filter(inside).reverse();
  const moodDays = Object.keys(data.moods).filter((day) => day.slice(0, 4) === year);
  const months = Array.from({ length: 12 }, (_, i) => two(i + 1)).map((month) => {
    const during = ({ date }: { date: string }) => date.slice(5, 7) === month;
    return { month: Number(month), entries: entries.filter(during), wins: wins.filter(during) };
  }).filter((item) => item.entries.length || item.wins.length);
  return {
    entries,
    wins: wins.filter((win) => !win.wish),
    wishes: wins.filter((win) => win.wish),
    moodDays: moodDays.length,
    topMood: mostOf(moodDays.map((day) => data.moods[day])) as { value: MoodId; count: number } | null,
    busiestMonth: mostOf(entries.map((entry) => entry.date.slice(5, 7))),
    months,
  };
};
