import React, { useEffect, useRef, useState } from 'react';
import { PrivateSpace } from '../../hooks/usePrivateSpace';
import { OnlineState } from '../../lib/online-sync';
import { LoadImage } from './PrivatePicture';
import { ListName, PrivateData, today } from '../../data/private-space';
import { keptDays } from '../../data/private-year';
import { canEncrypt } from '../../lib/vault';
import PrivateGate from './PrivateGate';
import Journal from './Journal';
import Wins from './Wins';
import TodoList from './TodoList';
import BucketList from './BucketList';
import MyYear from './MyYear';
import RoomWindow from './RoomWindow';
import SafetyPanel from './SafetyPanel';
import '../../assets/styles/Private.scss';

export interface ListProps {
  data: PrivateData;
  update: (change: (current: PrivateData) => PrivateData) => void;
  remove: (list: ListName, id: string) => void;
  addImage: (file: Blob) => Promise<string>;
  loadImage: LoadImage;
  /** Counts, per journal page, how often another device changed it while it was open here */
  revisions: Record<string, number>;
}

const tabs = [
  { id: 'journal', label: 'Journal', View: Journal },
  { id: 'wins', label: 'Wins', View: Wins },
  { id: 'tasks', label: 'To do', View: TodoList },
  { id: 'wishes', label: 'Bucket list', View: BucketList },
  { id: 'year', label: 'My year', View: MyYear },
];

const saveLabels = { saving: 'Saving...', failed: 'Not saved: this browser refused to store it. Copy your text before leaving.' };

/** Shown once the words are safe in this browser; `off` is a site without an online space */
const onlineLabels: Record<OnlineState, string> = {
  off: 'Saved',
  sending: 'Saved here, sending...',
  synced: 'Saved online',
  offline: 'Saved here. It goes online when the connection is back.',
  'other-password': 'Saved in this browser only: the online space has another password. Lock, then unlock with that one.',
  'pictures-missing': 'Words saved online. Some pictures are not sent yet.',
};

function PrivatePage({ space }: { space: PrivateSpace }) {
  const { data, update } = space;
  const [tab, setTab] = useState(tabs[0].id);
  const [undo, setUndo] = useState<{ run: () => void } | null>(null);
  const isOpen = data !== null;
  const wasOpen = useRef(isOpen);

  useEffect(() => {
    if (!isOpen) setUndo(null); // never keep deleted text in memory after locking
    // Unlocking and locking replace the whole page, so keyboard focus moves to the new heading
    if (isOpen !== wasOpen.current) document.querySelector<HTMLElement>('.private h1')?.focus({ preventScroll: true });
    wasOpen.current = isOpen;
  }, [isOpen]);

  if (!canEncrypt()) {
    return (
      <main className="private" data-scene="blue">
        <h1 data-page-title tabIndex={-1}>Private space</h1>
        <p>This browser can only encrypt on a secure address. Open the site through https:// or localhost.</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="private room is-locked" data-scene="blue">
        <RoomWindow data={null} />
        <PrivateGate key={String(space.exists)} space={space} />
      </main>
    );
  }

  const remove = (list: ListName, id: string) => {
    let index = -1;
    let removed: { id: string } | undefined;
    update((current) => {
      const items = current[list] as { id: string }[];
      index = items.findIndex((item) => item.id === id);
      removed = items[index];
      return { ...current, [list]: items.filter((item) => item.id !== id) };
    });
    if (!removed) return;
    const item = removed;
    setUndo({
      run: () => {
        update((current) => {
          const restored: { id: string }[] = [...current[list]];
          restored.splice(index, 0, item);
          return { ...current, [list]: restored };
        });
        setUndo(null);
      },
    });
  };

  const now = today();
  const [year, month, date] = now.split('-').map(Number);
  const day = new Date(year, month - 1, date);
  const kept = keptDays(data, now).length;
  const { View } = tabs.find((item) => item.id === tab)!;

  return (
    <main className="private room" data-scene="blue">
      <div className="room-side">
        <RoomWindow data={data} />
        <div className="room-day">
          <h1 data-page-title tabIndex={-1}>
            <span>{day.toLocaleDateString('en-GB', { weekday: 'long' })}</span> {day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}
          </h1>
          <p className="meta">
            {kept ? `${kept} ${kept === 1 ? 'day' : 'days'} kept in ${year}, each one a star.` : 'Write, add a win or mark your mood, and today becomes a star.'}
          </p>
          <div className="room-tools">
            <button type="button" className="button" onClick={space.lock}>Lock</button>
            <span className={`save-state is-${space.saveState}`} role="status">{space.saveState === 'saved' ? onlineLabels[space.onlineState] : saveLabels[space.saveState]}</span>
          </div>
        </div>
      </div>
      <div className="room-main">
        <nav className="private-tabs" aria-label="My space">
          {tabs.map(({ id, label }) => (
            <button key={id} type="button" aria-current={id === tab ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
          ))}
        </nav>
        <div className="private-view" key={tab}>
          <View data={data} update={update} remove={remove} addImage={space.addImage} loadImage={space.loadImage} revisions={space.revisions} />
        </div>
        <SafetyPanel space={space} />
      </div>
      <div className="undo" role="status">
        {undo && <p>Deleted. <button type="button" className="text-button" onClick={undo.run}>Undo</button> <button type="button" className="text-button" onClick={() => setUndo(null)}>Dismiss</button></p>}
      </div>
    </main>
  );
}

export default PrivatePage;
