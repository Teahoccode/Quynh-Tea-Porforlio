import React from 'react';
import { MoodId, today } from '../../data/private-space';
import { moods } from '../../data/private-year';
import { ListProps } from './PrivatePage';

interface Props extends Pick<ListProps, 'data' | 'update'> {
  /** Leave out for today, so a page left open past midnight still marks the right day */
  day?: string;
  label: string;
}

/** Choosing the same mood again clears it */
function MoodPicker({ day, label, data, update }: Props) {
  const choose = (id: MoodId) => update((current) => {
    const next = { ...current.moods };
    const target = day || today();
    if (next[target] === id) delete next[target];
    else next[target] = id;
    return { ...current, moods: next };
  });

  return (
    <div className="mood-picker" role="group" aria-label={label}>
      {moods.map((mood) => (
        <button key={mood.id} type="button" aria-pressed={data.moods[day || today()] === mood.id} onClick={() => choose(mood.id)}>
          <i className={`mood mood-${mood.id}`} aria-hidden="true">{mood.label[0]}</i>{mood.label}
        </button>
      ))}
    </div>
  );
}

export default MoodPicker;
