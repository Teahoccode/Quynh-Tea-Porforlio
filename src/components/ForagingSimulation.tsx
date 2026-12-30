import React, { CSSProperties, useEffect, useMemo, useState } from 'react';
import { DURATION, EMPTY_SPOT, FRAME, FRUIT, Pair, Point, Settings, simulate, slideSettings } from '../lib/foraging-model';
import { prefersStill } from '../lib/motion';
import '../assets/styles/ForagingSimulation.scss';

const SPEED = 16; // seconds of forest time shown per real second
const VIEW = { left: -90, right: 175, bottom: -15, top: 120 }; // part of the forest that is drawn, in metres
const WIDTH = VIEW.right - VIEW.left;
const HEIGHT = VIEW.top - VIEW.bottom;

const sliders: { key: keyof Settings; label: string; min: number; max: number; step: number; show: (value: number) => string; hint: string }[] = [
  { key: 'honesty', label: 'Honesty of the red monkey', min: 0, max: 1, step: 0.05, show: (v) => `${Math.round(v * 100)}% true`, hint: 'The blue monkey is always honest.' },
  { key: 'detail', label: 'Detail in a call', min: 0, max: 1, step: 0.02, show: (v) => v.toFixed(2), hint: 'More detail says more, but is harder to hear.' },
  { key: 'distance', label: 'Distance they like to keep', min: 10, max: 80, step: 1, show: (v) => `${v} m`, hint: 'Calls fade as they move apart.' },
];

const toView = ({ x, y }: Point) => ({ x: x - VIEW.left, y: VIEW.top - y });
const place = (point: Point): CSSProperties => {
  const { x, y } = toView(point);
  return { left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%` };
};
const line = (frames: Pair[], who: 0 | 1) => frames.map((pair) => {
  const { x, y } = toView(pair[who]);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}).join(' ');
const percent = (value: number) => `${Math.round(value * 100)}%`;

function MonkeyHead({ at, name }: { at: Point; name: string }) {
  const { x, y } = toView(at);
  return (
    <g className={`monkey is-${name}`} transform={`translate(${x} ${y})`}>
      <circle cx="-4" cy="-0.6" r="1.7" />
      <circle cx="4" cy="-0.6" r="1.7" />
      <circle r="4" />
      <path className="face" d="M-2.6 0.2C-2.6-2.4-0.4-2.2 0-1.2 0.4-2.2 2.6-2.4 2.6 0.2 2.6 2.4 1.2 3 0 3S-2.6 2.4-2.6 0.2Z" />
      <circle className="eye" cx="-1.1" cy="-0.2" r="0.45" />
      <circle className="eye" cx="1.1" cy="-0.2" r="0.45" />
    </g>
  );
}

/** The model from the slides, solved in the browser. Every slider move solves it again. */
function ForagingSimulation() {
  const [settings, setSettings] = useState(slideSettings);
  const [time, setTime] = useState(DURATION);
  const [playing, setPlaying] = useState(false);
  const [still] = useState(prefersStill);
  const frames = useMemo(() => simulate(settings), [settings]);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    const advance = (now: number) => {
      const passed = ((now - last) / 1000) * SPEED;
      last = now;
      setTime((current) => Math.min(DURATION, current + passed));
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    if (time >= DURATION) setPlaying(false);
  }, [time]);

  const play = () => {
    if (!playing && time >= DURATION) setTime(0);
    setPlaying(!playing);
  };

  const index = Math.min(frames.length - 1, Math.round(time / FRAME));
  const seen = frames.slice(0, index + 1);
  const [red, blue] = frames[index];
  const end = frames[frames.length - 1][1];
  const miss = Math.round(Math.hypot(end.x - FRUIT.x, end.y - FRUIT.y));

  return (
    <div className="post-media simulation">
      <div className="forest">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Paths of two monkeys after ${Math.round(time)} seconds. The blue monkey ends ${miss} metres from the fruit.`}>
          <g className="fruit" transform={`translate(${toView(FRUIT).x} ${toView(FRUIT).y})`}>
            <circle cx="-2.6" cy="1.4" r="2.6" /><circle cx="2.6" cy="1.4" r="2.6" /><circle cy="-2.4" r="2.6" />
          </g>
          <circle className="empty-spot" cx={toView(EMPTY_SPOT).x} cy={toView(EMPTY_SPOT).y} r="5" />
          <polyline className="path is-red" points={line(seen, 0)} />
          <polyline className="path is-blue" points={line(seen, 1)} />
          <MonkeyHead at={red} name="red" />
          <MonkeyHead at={blue} name="blue" />
        </svg>
        <span className="forest-label is-fruit" style={place(FRUIT)}>Real fruit</span>
        <span className="forest-label" style={place(EMPTY_SPOT)}>Empty spot</span>
      </div>

      <div className="timeline">
        {!still && <button type="button" className="button" onClick={play}>{playing ? 'Pause' : 'Play'}</button>}
        <label>
          <span>Time: {Math.round(time)} s</span>
          <input type="range" min={0} max={DURATION} step={FRAME} value={time} onChange={(e) => { setPlaying(false); setTime(Number(e.target.value)); }} />
        </label>
      </div>

      <div className="simulation-body">
        <div className="controls">
          {sliders.map(({ key, label, min, max, step, show, hint }) => (
            <label key={key}>
              <span>{label}</span>
              <b>{show(settings[key])}</b>
              <input type="range" min={min} max={max} step={step} value={settings[key]} aria-valuetext={show(settings[key])}
                onChange={(e) => setSettings({ ...settings, [key]: Number(e.target.value) })} />
              <small>{hint}</small>
            </label>
          ))}
        </div>
        <div className="minds">
          <table>
            <caption>Inside their heads at {Math.round(time)} s</caption>
            <thead><tr><td /><th scope="col">Knows the real fruit</th><th scope="col">Believes the empty spot</th></tr></thead>
            <tbody>
              <tr><th scope="row"><i className="dot is-red" />Red</th><td>{percent(red.knows)}</td><td>{percent(red.fooled)}</td></tr>
              <tr><th scope="row"><i className="dot is-blue" />Blue</th><td>{percent(blue.knows)}</td><td>{percent(blue.fooled)}</td></tr>
            </tbody>
          </table>
          <p>The blue monkey ends <strong>{miss} m</strong> from the fruit.</p>
          <p className="again">
            <button type="button" onClick={() => setSettings(slideSettings)}>Back to the values in our slides</button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ForagingSimulation;
