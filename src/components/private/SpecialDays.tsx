import React, { FormEvent, useState } from 'react';
import { newId, showDate, SpecialDay, today } from '../../data/private-space';
import { countdown, daysBetween, nextTime } from '../../data/private-year';
import EditableText from './EditableText';
import { ListProps } from './PrivatePage';

function SpecialDays({ data, update, remove }: Pick<ListProps, 'data' | 'update' | 'remove'>) {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [yearly, setYearly] = useState(true);
  const [error, setError] = useState('');
  const now = today();

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !date) { setError('A special day needs a name and a date.'); return; }
    const fresh: SpecialDay = { id: newId(), name: name.trim(), date, yearly };
    update((current) => ({ ...current, specialDays: [...current.specialDays, fresh] }));
    setName('');
    setDate('');
    setError('');
  };

  const rename = (id: string, value: string) => update((current) => ({
    ...current,
    specialDays: current.specialDays.map((item) => (item.id === id ? { ...item, name: value } : item)),
  }));

  // Coming days first, nearest on top; days that have passed follow
  const days = data.specialDays
    .map((item) => { const next = nextTime(item, now); return { ...item, next, left: daysBetween(now, next) }; })
    .sort((a, b) => Number(a.left < 0) - Number(b.left < 0) || Math.abs(a.left) - Math.abs(b.left));

  const about = ({ date: first, next }: { date: string; next: string }) => {
    const years = Number(next.slice(0, 4)) - Number(first.slice(0, 4));
    return `${showDate(next)}${years > 0 ? `, ${years} ${years === 1 ? 'year' : 'years'} since ${first.slice(0, 4)}` : ''}`;
  };

  return (
    <div className="special-days">
      <h2>Special days</h2>
      <form className="add" onSubmit={add}>
        <input aria-label="New special day" placeholder="A birthday, a first day, a promise..." value={name} onChange={(e) => setName(e.target.value)} />
        <input type="date" aria-label="Date of the special day" value={date} onChange={(e) => setDate(e.target.value)} />
        <label className="every-year"><input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} /> Every year</label>
        <button type="submit" className="button">Add</button>
      </form>
      <p className="form-error" role="alert">{error}</p>
      {!days.length && <p className="meta">No special days yet. They get a ring in the year above, and the journal reminds you a week ahead.</p>}
      <ul>
        {days.map((item) => (
          <li key={item.id} className={item.left < 0 ? 'is-past' : undefined}>
            <strong>{countdown(item.left)}</strong>
            <div>
              <EditableText label="Special day" value={item.name} onChange={(value) => rename(item.id, value)} onEmpty={() => remove('specialDays', item.id)} />
              <p className="meta">{about(item)}</p>
            </div>
            <button type="button" className="text-button" aria-label={`Delete: ${item.name}`} onClick={() => remove('specialDays', item.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default SpecialDays;
