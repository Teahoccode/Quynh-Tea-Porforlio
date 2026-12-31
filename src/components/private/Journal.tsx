import React, { lazy, Suspense, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { Entry, MONTHS, newId, pageOf, picturesIn, today } from '../../data/private-space';
import { moodLabel } from '../../data/private-year';
import PrivatePicture from './PrivatePicture';
import Today from './Today';
import { ListProps } from './PrivatePage';

// The editor is large, so visitors of the portfolio never download it
const NoteEditor = lazy(() => import('./NoteEditor'));

function Journal({ data, update, remove, addImage, loadImage, revisions }: ListProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const adding = useRef(false);
  const entry = data.journal.find((item) => item.id === openId);

  const write = () => {
    const fresh: Entry = { id: newId(), date: today(), title: '', text: '' };
    update((current) => ({ ...current, journal: [fresh, ...current.journal] }));
    setOpenId(fresh.id);
  };

  const edit = (change: Partial<Entry>) => update((current) => ({
    ...current,
    journal: current.journal.map((item) => (item.id === openId ? { ...item, ...change } : item)),
  }));

  const addLater = (id: string, pictures: JSONContent[]) => update((current) => ({
    ...current,
    journal: current.journal.map((item) => {
      if (item.id !== id) return item;
      const page = pageOf(item);
      return { ...item, doc: { ...page, content: [...(page.content || []), ...pictures] } };
    }),
  }));

  const closeEntry = () => {
    // A page that was opened but never written on is not kept
    if (!adding.current && entry && !entry.title.trim() && !entry.text.trim() && !picturesIn([entry]).length) {
      update((current) => ({ ...current, journal: current.journal.filter((item) => item.id !== entry.id) }));
    }
    setOpenId(null);
  };

  if (entry) {
    return (
      <div className="page-editor">
        <div className="page-tools">
          <button type="button" className="text-button" onClick={closeEntry}>All entries</button>
          <input type="date" aria-label="Date" value={entry.date} onChange={(e) => e.target.value && edit({ date: e.target.value })} />
          <button type="button" className="text-button" onClick={() => { remove('journal', entry.id); setOpenId(null); }}>Delete</button>
        </div>
        <input className="page-title" aria-label="Title" placeholder="Title" autoFocus={!entry.title} value={entry.title} onChange={(e) => edit({ title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
            e.preventDefault();
            document.querySelector<HTMLElement>('.note-text')?.focus();
          }} />
        <Suspense fallback={<p className="meta">Opening the page...</p>}>
          <NoteEditor key={`${entry.id}-${revisions[entry.id] || 0}`} content={pageOf(entry)} onChange={(doc, text) => edit({ doc, text })} addImage={addImage} loadImage={loadImage}
            onAdding={(value) => { adding.current = value; }} addLater={(pictures) => addLater(entry.id, pictures)} />
        </Suspense>
      </div>
    );
  }

  const entries = [...data.journal].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <div className="list-head">
        <h2>Journal</h2>
        <button type="button" className="button" onClick={write}>Write an entry</button>
      </div>
      <Today data={data} update={update} openEntry={setOpenId} />
      {!entries.length && <p className="meta">Nothing written yet. The first page is yours.</p>}
      <ul className="entries">
        {entries.map((item) => {
          const [picture] = picturesIn([item]);
          const [year, month, date] = item.date.split('-');
          const mood = data.moods[item.date];
          return (
            <li key={item.id}>
              <button type="button" onClick={() => setOpenId(item.id)}>
                <span className="entry-day">
                  <b>{Number(date)}</b> {MONTHS[Number(month) - 1]} {year}
                  {mood && <i className={`mood mood-${mood}`} title={moodLabel(mood)}><span aria-hidden="true">{moodLabel(mood)?.[0]}</span><span className="visually-hidden">Mood: {moodLabel(mood)}</span></i>}
                </span>
                <strong>{item.title || 'Untitled'}</strong>
                <span className="excerpt">{item.text.slice(0, 200)}</span>
                {picture && <span className="thumb"><PrivatePicture id={picture} alt="" load={loadImage} /></span>}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default Journal;
