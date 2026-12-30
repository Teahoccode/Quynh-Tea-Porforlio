import React from 'react';
import { MONTHS, picturesIn, PrivateData } from '../../data/private-space';
import { moodLabel, reviewYear } from '../../data/private-year';
import PrivatePicture, { LoadImage } from './PrivatePicture';

const PICTURES = 6; // pictures shown from the year's journal
const count = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;

/** The year told back, from what was written down in it */
function YearReview({ data, year, loadImage }: { data: PrivateData; year: string; loadImage: LoadImage }) {
  const { entries, wins, wishes, moodDays, topMood, busiestMonth, months } = reviewYear(data, year);
  const pictures = Array.from(new Set(picturesIn(entries))).slice(0, PICTURES);
  const monthName = (value: string) => MONTHS[Number(value) - 1];

  return (
    <div className="year-review">
      <h2>Looking back at {year}</h2>
      {!entries.length && !wins.length && !wishes.length && !moodDays && (
        <p className="meta">Nothing from {year} yet. Journal pages, things you did, finished wishes and moods will gather here.</p>
      )}
      <div className="review-story">
        {entries.length > 0 && (
          <p>You wrote <strong>{count(entries.length, 'journal page', 'journal pages')}</strong>{entries.length > 2 && busiestMonth && busiestMonth.count > entries.length / 2 && `, most of them in ${monthName(busiestMonth.value)}`}.</p>
        )}
        {wins.length > 0 && <p>You did <strong>{count(wins.length, 'thing', 'things')}</strong> worth writing down.</p>}
        {wishes.length > 0 && <p><strong>{count(wishes.length, 'wish', 'wishes')}</strong> from your bucket list came true.</p>}
        {moodDays > 0 && !topMood && <p>You marked the mood of <strong>{count(moodDays, 'day', 'days')}</strong>.</p>}
        {topMood && <p>Your most common mood was <strong>{moodLabel(topMood.value)?.toLowerCase()}</strong>, on {topMood.count} of the {count(moodDays, 'day', 'days')} you marked.</p>}
      </div>
      {pictures.length > 0 && (
        <div className="review-pictures">
          {pictures.map((id) => <div key={id}><PrivatePicture id={id} alt="" load={loadImage} /></div>)}
        </div>
      )}
      {months.length > 0 && (
        <ol className="review-months">
          {months.map((item) => (
            <li key={item.month}>
              <h3>{MONTHS[item.month - 1]}</h3>
              <ul>
                {item.wins.map((win) => <li key={win.id}><strong>{win.text}</strong>{win.wish && <span className="meta"> A wish come true</span>}</li>)}
                {item.entries.map((entry) => <li key={entry.id}>{entry.title || 'Untitled'} <span className="meta">Journal, {Number(entry.date.slice(8))} {MONTHS[item.month - 1]}</span></li>)}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default YearReview;
