import React, { useEffect, useRef, useState } from 'react';
import { PrivateSpace } from '../../hooks/usePrivateSpace';
import { LoadImage } from './PrivatePicture';
import { ListName, PrivateData } from '../../data/private-space';
import { canEncrypt } from '../../lib/vault';
import PrivateGate from './PrivateGate';
import Journal from './Journal';
import Wins from './Wins';
import TodoList from './TodoList';
import BucketList from './BucketList';
import MyYear from './MyYear';
import SafetyPanel from './SafetyPanel';
import '../../assets/styles/Private.scss';

export interface ListProps {
  data: PrivateData;
  update: (change: (current: PrivateData) => PrivateData) => void;
  remove: (list: ListName, id: string) => void;
  addImage: (file: Blob) => Promise<string>;
  loadImage: LoadImage;
}

const tabs = [
  { id: 'journal', label: 'Journal', View: Journal },
  { id: 'wins', label: 'Wins', View: Wins },
  { id: 'tasks', label: 'To do', View: TodoList },
  { id: 'wishes', label: 'Bucket list', View: BucketList },
  { id: 'year', label: 'My year', View: MyYear },
];

const saveLabels = { saved: 'Saved', saving: 'Saving...', failed: 'Not saved: this browser refused to store it. Copy your text before leaving.' };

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
    return <main className="private" data-scene="blue"><PrivateGate key={String(space.exists)} space={space} /></main>;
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

  const { View } = tabs.find((item) => item.id === tab)!;

  return (
    <main className="private" data-scene="blue">
      <div className="private-head">
        <h1 data-page-title tabIndex={-1}>Private space</h1>
        <div>
          <span className={`save-state is-${space.saveState}`} role="status">{saveLabels[space.saveState]}</span>
          <button type="button" className="button" onClick={space.lock}>Lock</button>
        </div>
      </div>
      <nav className="private-tabs" aria-label="Private space">
        {tabs.map(({ id, label }) => (
          <button key={id} type="button" aria-current={id === tab ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      <div className="private-view" key={tab}>
        <View data={data} update={update} remove={remove} addImage={space.addImage} loadImage={space.loadImage} />
      </div>
      <SafetyPanel space={space} />
      <div className="undo" role="status">
        {undo && <p>Deleted. <button type="button" className="text-button" onClick={undo.run}>Undo</button> <button type="button" className="text-button" onClick={() => setUndo(null)}>Dismiss</button></p>}
      </div>
    </main>
  );
}

export default PrivatePage;
