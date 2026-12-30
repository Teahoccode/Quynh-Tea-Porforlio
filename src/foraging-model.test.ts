import { learning, simulate, slideSettings, spreadWidth, talkRate } from './lib/foraging-model';

/** Two equally honest monkeys that stay `d` metres apart, as in questions 1 to 3 of the slides */
const atDistance = (d: number, detail: number, honesty: number) => {
  let knows = 0;
  let fooled = 0;
  let t90 = 0;
  for (let time = 0; time < 3000; time += 0.05) {
    const change = learning(knows, fooled, knows, honesty, d, detail);
    knows += change.knows * 0.05;
    fooled += change.fooled * 0.05;
    if (!t90 && knows >= 0.9) t90 = time;
  }
  return { efficiency: knows - fooled, t90 };
};

test('c = 225 keeps the monkeys about 40 m apart', () => {
  expect(spreadWidth(40)).toBeCloseTo(225, 0);
});

test('half lies cut efficiency by 37% at 20 m and 15% at 60 m', () => {
  expect(1 - atDistance(20, 0.3, 0.5).efficiency).toBeCloseTo(0.37, 2);
  expect(1 - atDistance(60, 0.3, 0.5).efficiency).toBeCloseTo(0.15, 2);
});

test('a medium level of detail is fastest, and full detail costs more when they are close', () => {
  const slower = (d: number) => atDistance(d, 1, 1).t90 / atDistance(d, 0.28, 1).t90 - 1;
  expect(atDistance(40, 0.3, 1).t90).toBeLessThan(atDistance(40, 0.1, 1).t90);
  expect(atDistance(40, 0.3, 1).t90).toBeLessThan(atDistance(40, 0.8, 1).t90);
  expect(slower(20)).toBeCloseTo(0.2, 1);
  expect(slower(60)).toBeCloseTo(0.04, 1);
  expect(talkRate(40, 0)).toBe(0);
});

test('with the values of the slides, the liar reaches the fruit and the honest monkey turns back', () => {
  const frames = simulate(slideSettings);
  const [liar, honest] = frames[frames.length - 1];
  expect(Math.hypot(liar.x - 120, liar.y - 80)).toBeLessThan(5);
  expect(Math.hypot(honest.x - 85, honest.y - 86)).toBeLessThan(5); // where the blue path ends on slide 28
  expect(Math.max(...frames.map((pair) => pair[1].x))).toBeGreaterThan(110);
  expect(simulate({ ...slideSettings, honesty: 1 }).every((pair) => pair[1].fooled === 0)).toBe(true);
});
