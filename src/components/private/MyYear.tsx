import React, { CSSProperties, useState } from 'react';
import { MONTHS, showDate, today } from '../../data/private-space';
import { daysInMonth, inYear, moodLabel, specialOn } from '../../data/private-year';
import MoodPicker from './MoodPicker';
import SpecialDays from './SpecialDays';
import YearReview from './YearReview';
import { ListProps } from './PrivatePage';

const two = (value: number) => String(value).padStart(2, '0');

function MyYear({ data, update, remove, loadImage }: ListProps) {
  const now = today();
  const [day, setDay] = useState(now);
  const year = day.slice(0, 4);

  const turnTo = (step: number) => {
    const next = inYear(day, Number(year) + step);
    setDay(next > now ? now : next);
  };

  const cell = (month: number, date: number) => {
    const value = `${year}-${two(month)}-${two(date)}`;
    const mood = data.moods[value];
    const special = specialOn(data, value).map((item) => item.name).join(', ');
    const about = [showDate(value), moodLabel(mood), special].filter(Boolean).join(', ');
    return (
      // The keyboard uses the date field above, so the grid does not add 365 tab stops
      <button key={value} type="button" tabIndex={-1} aria-label={about} title={about} aria-pressed={value === day}
        disabled={value > now} className={`${mood ? `mood mood-${mood}` : 'mood'}${special ? ' is-special' : ''}`}
        style={{ '--month': month, '--date': date } as CSSProperties} onClick={() => setDay(value)}>
        {moodLabel(mood)?.[0]}
      </button>
    );
  };

  return (
    <>
      <div className="list-head">
        <h2>{year} in moods</h2>
        <div className="year-steps">
          <button type="button" className="text-button" disabled={Number(year) < 2} onClick={() => turnTo(-1)}>Previous year</button>
          <button type="button" className="text-button" disabled={year >= now.slice(0, 4)} onClick={() => turnTo(1)}>Next year</button>
        </div>
      </div>
      <div className="mood-day">
        <input type="date" aria-label="Day" max={now} value={day} onChange={(e) => e.target.value && e.target.value <= now && setDay(e.target.value)} />
        <MoodPicker day={day} label={`Mood on ${showDate(day)}`} data={data} update={update} />
        {specialOn(data, day).length > 0 && <p>{specialOn(data, day).map((item) => item.name).join(', ')}</p>}
      </div>
      <div className="pixels" role="group" aria-label={`Every day of ${year}`}>
        {MONTHS.map((name, i) => (
          <React.Fragment key={name}>
            <span className="pixel-month" style={{ '--month': i + 1 } as CSSProperties}><abbr title={name}>{name.slice(0, 3)}</abbr></span>
            {Array.from({ length: daysInMonth(Number(year), i + 1) }, (_, d) => cell(i + 1, d + 1))}
          </React.Fragment>
        ))}
      </div>
      <SpecialDays data={data} update={update} remove={remove} />
      <YearReview data={data} year={year} loadImage={loadImage} />
    </>
  );
}

export default MyYear;
