import { prefersStill } from './motion';

const COLOURS = ['#e2c99e', '#9792cb', '#aa74a0', '#852736', '#414b9e', '#f4e6e4'];
const PETALS = 110; // how many petals fly up
const LASTS = 2600; // milliseconds

/** A burst of petals in the palette colours, rising from the given element. Nothing happens on devices that ask for less movement. */
export function celebrate(from: Element) {
  if (!window.matchMedia || prefersStill()) return;
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');
  if (!pen) return;

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  canvas.className = 'celebration';
  canvas.setAttribute('aria-hidden', 'true');
  pen.scale(ratio, ratio);
  document.body.appendChild(canvas);

  const box = from.getBoundingClientRect();
  const petals = Array.from({ length: PETALS }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2;
    const speed = 380 + Math.random() * 560;
    return {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 5 + Math.random() * 8,
      turn: Math.random() * 6,
      spin: (Math.random() - 0.5) * 9,
      colour: COLOURS[i % COLOURS.length],
    };
  });

  const begin = performance.now();
  let last = begin;
  const draw = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const age = (now - begin) / LASTS;
    if (age >= 1) { canvas.remove(); return; }
    pen.clearRect(0, 0, window.innerWidth, window.innerHeight);
    pen.globalAlpha = Math.min(1, (1 - age) * 2.5);
    petals.forEach((petal) => {
      petal.vx *= 1 - 1.5 * dt;
      petal.vy = petal.vy * (1 - 1.5 * dt) + 620 * dt;
      petal.x += petal.vx * dt;
      petal.y += petal.vy * dt;
      petal.turn += petal.spin * dt;
      pen.save();
      pen.translate(petal.x, petal.y);
      pen.rotate(petal.turn);
      pen.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(petal.turn * 1.4))); // looks as if it tumbles
      pen.fillStyle = petal.colour;
      pen.beginPath();
      pen.ellipse(0, 0, petal.size, petal.size * 0.55, 0, 0, Math.PI * 2);
      pen.fill();
      pen.restore();
    });
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
