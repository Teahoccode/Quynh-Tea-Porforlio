import React, { CSSProperties } from 'react';
import { PrivateData, today } from '../../data/private-space';
import { keptDays, moodLabel, moonPhase } from '../../data/private-year';

const WIDTH = 300;
const HEIGHT = 400;
const HORIZON = 285; // stars stay above the hills
const fraction = (value: number) => value - Math.floor(value);

/** Spreads numbered stars evenly over the sky, always inside the arch */
const starAt = (n: number) => {
  const y = 26 + fraction(n * 0.569840291) * (HORIZON - 26);
  const reach = (y < 150 ? Math.sqrt(150 ** 2 - (150 - y) ** 2) : 150) - 14;
  return { x: WIDTH / 2 + (fraction(n * 0.7548776662) * 2 - 1) * reach, y };
};

const dayNumber = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return Math.round((Date.UTC(year, month - 1, date) - Date.UTC(year, 0, 1)) / 86400000) + 1;
};

/** Bright part of the moon: a half circle closed by the curve between light and dark */
const moonPath = (phase: number, r: number) => {
  const toFull = phase <= 0.5 ? phase : 1 - phase;
  const bend = Math.cos(2 * Math.PI * toFull);
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(bend) * r} ${r} 0 0 ${bend > 0 ? 0 : 1} 0 ${-r}Z`;
};

const SPARK = 'M0-7C.7-1.8 1.8-.7 7 0 1.8.7.7 1.8 0 7-.7 1.8-1.8.7-7 0-1.8-.7-.7-1.8 0-7Z';

/** The window of the room. Each day with a page, a win or a mood is a star; today's mood colours the horizon; the moon is tonight's. */
function RoomWindow({ data }: { data: PrivateData | null }) {
  const now = today();
  const days = data ? keptDays(data, now) : [];
  const mood = data?.moods[now];
  const phase = moonPhase(now);
  const about = data
    ? `Night sky with ${days.length} ${days.length === 1 ? 'star' : 'stars'}, one for each day kept this year${mood ? `. The horizon has the colour of today's mood, ${moodLabel(mood)?.toLowerCase()}` : ''}`
    : 'Night sky behind a closed window';

  return (
    <div className={`window${mood ? ` sky-${mood}` : ''}${data ? '' : ' is-closed'}`}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label={about}>
        <g className="far-stars">
          {Array.from({ length: 46 }, (_, i) => {
            const { x, y } = starAt(i + 400);
            return <circle key={i} cx={x} cy={y} r={i % 4 ? 0.6 : 0.95} />;
          })}
        </g>
        <g className="moon" transform="translate(212 104)">
          <circle r="21" />
          <path d={moonPath(phase, 21)} transform={phase > 0.5 ? 'scale(-1 1)' : undefined} />
        </g>
        {days.map(({ day, win }) => {
          const n = dayNumber(day);
          const { x, y } = starAt(n);
          return (
            <g key={day} transform={`translate(${x} ${y})`}>
              <g className={`star${win ? ' is-win' : ''}${day === now ? ' is-today' : ''}`} style={{ '--n': n % 9 } as CSSProperties}>
                {win ? <path d={SPARK} /> : <circle r="1.9" />}
              </g>
            </g>
          );
        })}
        <path className="hill is-far" d="M0 318C40 292 78 300 112 316S190 336 226 306 280 292 300 300V400H0Z" />
        <path className="hill" d="M0 352C52 330 96 338 142 352S240 372 300 336V400H0Z" />
      </svg>
    </div>
  );
}

export default RoomWindow;
