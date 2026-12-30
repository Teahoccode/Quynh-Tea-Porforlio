import React, { FormEvent, useRef, useState } from 'react';
import { newId, showDate, today, Win } from '../../data/private-space';
import { allWins } from '../../data/private-year';
import { celebrate } from '../../lib/celebrate';
import EditableText from './EditableText';
import { ListProps } from './PrivatePage';

function Wins({ data, update, remove }: ListProps) {
  const [text, setText] = useState('');
  const [date, setDate] = useState(today);
  const addButton = useRef<HTMLButtonElement>(null);

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    const win: Win = { id: newId(), text: text.trim(), date: date || today() };
    update((current) => ({ ...current, wins: [win, ...current.wins] }));
    setText('');
    setDate(today());
    if (addButton.current) celebrate(addButton.current);
  };

  const edit = (id: string, value: string) => update((current) => ({
    ...current,
    wins: current.wins.map((item) => (item.id === id ? { ...item, text: value } : item)),
  }));

  const wins = allWins(data);
  const years = Array.from(new Set(wins.map((win) => win.date.slice(0, 4))));

  return (
    <>
      <div className="list-head">
        <h2>Things I did</h2>
        {wins.length > 0 && <p className="meta">{wins.length} so far</p>}
      </div>
      <form className="add" onSubmit={add}>
        <input aria-label="New win" placeholder="Big or small, I did..." value={text} onChange={(e) => setText(e.target.value)} />
        <input type="date" aria-label="Date of the win" value={date} onChange={(e) => setDate(e.target.value)} />
        <button ref={addButton} type="submit" className="button">Add</button>
      </form>
      {!wins.length && <p className="meta">Nothing here yet. Getting through a hard week counts too.</p>}
      {years.map((year) => (
        <div key={year} className="wins">
          <h3>{year}</h3>
          <ul>
            {wins.filter((win) => win.date.slice(0, 4) === year).map((win) => (
              <li key={win.id}>
                <span className="meta">{showDate(win.date)}</span>
                {win.wish
                  ? <p className="win-text">{win.text}</p>
                  : <EditableText label="Win" value={win.text} onChange={(value) => edit(win.id, value)} onEmpty={() => remove('wins', win.id)} />}
                {win.wish
                  ? <span className="meta">From the bucket list</span>
                  : <button type="button" className="text-button" aria-label={`Delete: ${win.text}`} onClick={() => remove('wins', win.id)}>Delete</button>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

export default Wins;
