/* The two-monkey foraging model from our SCUDEM slides: same equations, same numbers.
   Monkey 0 (red) may lie. Monkey 1 (blue) is always honest. Distances in metres, time in seconds. */

export interface Point { x: number; y: number }
export interface Settings {
  /** How often the red monkey tells the truth, 0 to 1 (tau) */
  honesty: number;
  /** How detailed a call is, 0 to 1 (q) */
  detail: number;
  /** Distance the two monkeys like to keep (d*) */
  distance: number;
}
/** `knows` is I, what a monkey knows about the real fruit. `fooled` is D, how much it believes in the empty spot. */
export interface Monkey extends Point { vx: number; vy: number; knows: number; fooled: number }
export type Pair = [Monkey, Monkey];

export const FRUIT: Point = { x: 120, y: 80 };
export const EMPTY_SPOT: Point = { x: -60, y: 110 };
export const slideSettings: Settings = { honesty: 0.5, detail: 0.28, distance: 40 };

const MASS = 8, DAMPING = 4, NOISE = 0.3, PULL = 1;
const A = 0.01, B = 12.25;
const FIND_ALONE = 0.01, FIND_APART = 0.04, OVERLAP = 50, FORGET = 1e-4, FIND_OUT = 0.01;
const TALK = 0.1, USEFUL = 2;
const LOUDNESS = 80, FOREST = 5, HEARING = 50, HEARING_DETAIL = 20, SHARPNESS = 0.15;

/** c of the spread force, chosen so that attraction and repulsion balance at `distance` */
export const spreadWidth = (distance: number) => distance ** 2 / Math.log(B / A);

/** alpha(d): finding fruit alone, faster when the two search different areas */
export const searchRate = (d: number) => FIND_ALONE + FIND_APART * (1 - Math.exp(-d / OVERLAP));

/** beta(d, q): learning from a call that is both heard and useful */
export const talkRate = (d: number, detail: number) => {
  const heard = LOUDNESS - 20 * Math.log10(Math.max(d, 1)) - FOREST;
  const needed = HEARING + HEARING_DETAIL * detail;
  const detected = 1 / (1 + Math.exp(-SHARPNESS * (heard - needed)));
  return TALK * detected * (1 - Math.exp(-USEFUL * detail));
};

/** dI/dt and dD/dt of a listener */
export const learning = (knows: number, fooled: number, partnerKnows: number, partnerHonesty: number, d: number, detail: number) => {
  const talk = talkRate(d, detail) * partnerKnows;
  return {
    knows: (searchRate(d) + partnerHonesty * talk) * (1 - knows) - FORGET * knows,
    fooled: (1 - partnerHonesty) * talk * (1 - fooled) - FIND_OUT * fooled,
  };
};

/** Repeatable normal random numbers, so moving a slider changes the model and not the luck */
function normalFrom(seed: number) {
  let state = seed;
  const uniform = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform());
}

export const DURATION = 200;
const STEP = 0.02;
/** Seconds between two saved frames */
export const FRAME = 0.4;

/** One time step for `me`: forces move it, calls teach it */
function advance(me: Monkey, other: Monkey, otherHonesty: number, detail: number, c: number, normal: () => number): Monkey {
  const d = Math.hypot(me.x - other.x, me.y - other.y);
  const spread = A - B * Math.exp((-d * d) / c);
  const push = (axis: 'x' | 'y') => -(me[axis] - other[axis]) * spread
    - PULL * me.knows * (me[axis] - FRUIT[axis])
    - PULL * me.fooled * (me[axis] - EMPTY_SPOT[axis]);
  const kick = () => (NOISE * Math.sqrt(STEP) * normal()) / MASS;
  const vx = me.vx + ((push('x') - DAMPING * me.vx) / MASS) * STEP + kick();
  const vy = me.vy + ((push('y') - DAMPING * me.vy) / MASS) * STEP + kick();
  const change = learning(me.knows, me.fooled, other.knows, otherHonesty, d, detail);
  return {
    x: me.x + vx * STEP,
    y: me.y + vy * STEP,
    vx,
    vy,
    knows: me.knows + change.knows * STEP,
    fooled: me.fooled + change.fooled * STEP,
  };
}

/** Runs the whole search and returns one frame every FRAME seconds */
export function simulate({ honesty, detail, distance }: Settings, seed = 1): Pair[] {
  const normal = normalFrom(seed);
  const c = spreadWidth(distance);
  const start = (x: number): Monkey => ({ x, y: 0, vx: 0, vy: 0, knows: 0, fooled: 0 });
  let red = start(0);
  let blue = start(10);
  const frames: Pair[] = [[red, blue]];
  const perFrame = Math.round(FRAME / STEP);

  for (let n = 1; n <= Math.round(DURATION / STEP); n += 1) {
    const nextRed = advance(red, blue, 1, detail, c, normal);
    blue = advance(blue, red, honesty, detail, c, normal);
    red = nextRed;
    if (n % perFrame === 0) frames.push([red, blue]);
  }
  return frames;
}
