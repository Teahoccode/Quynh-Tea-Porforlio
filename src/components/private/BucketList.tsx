import React, { FormEvent, useState } from 'react';
import { newId, showDate, today, Wish } from '../../data/private-space';
import { celebrate } from '../../lib/celebrate';
import EditableText from './EditableText';
import { ListProps } from './PrivatePage';

function BucketList({ data, update, remove }: ListProps) {
  const [text, setText] = useState('');
  const achieved = data.wishes.filter((wish) => wish.doneOn).length;

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    update((current) => ({ ...current, wishes: [{ id: newId(), text: text.trim(), doneOn: '' }, ...current.wishes] }));
    setText('');
  };

  const edit = (id: string, change: Partial<Wish>) => update((current) => ({
    ...current,
    wishes: current.wishes.map((item) => (item.id === id ? { ...item, ...change } : item)),
  }));

  return (
    <>
      <div className="list-head">
        <h2>Bucket list</h2>
        {data.wishes.length > 0 && <p className="meta">{achieved} of {data.wishes.length} done</p>}
      </div>
      <form className="add" onSubmit={add}>
        <input aria-label="New wish" placeholder="Once in my life, I want to..." value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="button">Add</button>
      </form>
      {!data.wishes.length && <p className="meta">No wishes yet. Start with a big one.</p>}
      <ul className="wishes">
        {data.wishes.map((wish) => (
          <li key={wish.id} className={wish.doneOn ? 'is-done' : undefined}>
            <EditableText label="Wish" value={wish.text} onChange={(value) => edit(wish.id, { text: value })} onEmpty={() => remove('wishes', wish.id)} />
            {wish.doneOn && <p>Done on {showDate(wish.doneOn)}</p>}
            <div>
              <button type="button" className="text-button" aria-label={`${wish.doneOn ? 'Not done yet' : 'I did it'}: ${wish.text}`}
                onClick={(e) => {
                  if (!wish.doneOn) celebrate(e.currentTarget);
                  edit(wish.id, { doneOn: wish.doneOn ? '' : today() });
                }}>{wish.doneOn ? 'Not done yet' : 'I did it'}</button>
              <button type="button" className="text-button" aria-label={`Delete: ${wish.text}`} onClick={() => remove('wishes', wish.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default BucketList;
