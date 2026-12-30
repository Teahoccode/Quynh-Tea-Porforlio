import React from 'react';
import { today } from '../../data/private-space';
import { countdown, daysBetween, nextTime, onThisDay } from '../../data/private-year';
import MoodPicker from './MoodPicker';
import { ListProps } from './PrivatePage';

const SOON = 7; // days ahead that a special day is announced

/** Above the journal: today's mood, special days that are near, and what happened on this day in earlier years */
function Today({ data, update, openEntry }: Pick<ListProps, 'data' | 'update'> & { openEntry: (id: string) => void }) {
  const now = today();
  const near = data.specialDays
    .map((item) => ({ ...item, days: daysBetween(now, nextTime(item, now)) }))
    .filter(({ days }) => days >= 0 && days <= SOON)
    .sort((a, b) => a.days - b.days);
  const memories = onThisDay(data, now);
  const yearsAgo = (date: string) => {
    const years = Number(now.slice(0, 4)) - Number(date.slice(0, 4));
    return years === 1 ? 'A year ago' : `${years} years ago`;
  };

  return (
    <div className="today">
      <div className="today-mood">
        <h3>How is today?</h3>
        <MoodPicker label="Mood today" data={data} update={update} />
      </div>
      {near.length > 0 && (
        <ul className="today-special">
          {near.map(({ id, name, days }) => <li key={id}><strong>{name}</strong> {countdown(days)}</li>)}
        </ul>
      )}
      {memories.entries.length + memories.wins.length > 0 && (
        <div className="memories">
          <h3>On this day</h3>
          <ul>
            {memories.entries.map((entry) => (
              <li key={entry.id}>
                <span>{yearsAgo(entry.date)}</span>
                <div>
                  <button type="button" onClick={() => openEntry(entry.id)}>{entry.title || 'Untitled'}</button>
                  {entry.text && <p>{entry.text.slice(0, 160)}</p>}
                </div>
              </li>
            ))}
            {memories.wins.map((win) => (
              <li key={win.id}><span>{yearsAgo(win.date)}</span><div>You did it: {win.text}</div></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default Today;
