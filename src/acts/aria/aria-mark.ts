import type { Frame, Meta } from "ascii.rest";

// The ARIA mark as an ASCII piece, drawn from the geometry of the brand SVG
// (public/aria/ARIA_mark_dark.svg): eight identical blades around a ring, on a
// 100-unit square. The blades grow out of the ring in turn while the mark
// twists into place, and it carries on turning slowly, clockwise, under a
// drifting light. Each blade is folded along its spine, so one side catches the light first.

const COLS = 112;
const ROWS = 56;
const RAMP = " .:-=+*#%@";

export const meta: Meta = {
  name: "aria mark",
  category: "logos",
  note: "eight blades opening around a violet ring",
  cols: COLS,
  rows: ROWS,
  cell: 2,
  fps: 24,
  still: 4.75, // one eighth of a turn in, so it stands upright
  palette: [
    "#8088cc", // 0-3 blade, shadow to light: the brand's lavender up to white
    "#a5acdf",
    "#d3d7f1",
    "#ffffff",
    "#8a5cff", // 4 ring: Brand Violet, a touch lighter so thin glyphs hold up
  ],
};

const RING = 6.8;
const RING_HALF = 1.45; // the SVG's 1.15, thickened to survive the grid
const ROOT = 8;
const TIP = 46.5;
const OPEN = 1.7; // seconds for the whole bloom

// Half-width of a blade at each distance from the centre, off the SVG's cubic:
// distance 8, 11.85, 30.33, 46.5 against half-width 1.5, 5.98, 3.05, 0.
const WIDTH = new Float32Array(480);
for (let i = 0; i <= 2000; i++) {
  const t = i / 2000;
  const s = 1 - t;
  const b = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
  const r = b[0] * ROOT + b[1] * 11.85 + b[2] * 30.33 + b[3] * TIP;
  WIDTH[Math.min(479, Math.round(r * 10))] = b[0] * 1.5 + b[1] * 5.98 + b[2] * 3.05;
}
for (let i = ROOT * 10 + 1; i < 465; i++) if (!WIDTH[i]) WIDTH[i] = WIDTH[i - 1];

const easeOut = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
const STEP = Math.PI / 4;
const SUB = [0.17, 0.5, 0.83];
const SAMPLES = SUB.length ** 2;

// The turn eases in as the bloom finishes, then holds one revolution every 24s.
const TURN = (2 * Math.PI) / 24;
const TURN_FROM = 1;
const TURN_EASE = 1.5;
const turned = (t: number) => {
  const d = Math.max(0, t - TURN_FROM);
  return TURN * (d < TURN_EASE ? (d * d) / (2 * TURN_EASE) : d - TURN_EASE / 2);
};

export default function ariaMark(): Frame {
  const cells = COLS * ROWS;

  // Every sample point near the mark, in polar form, worked out once: turning
  // the mark is then a subtraction per sample, with no trigonometry in the loop.
  const cellOf: number[] = [];
  const radius: number[] = [];
  const angle: number[] = [];
  for (let i = 0; i < cells; i++) {
    const col = i % COLS;
    const row = (i - col) / COLS;
    for (const sy of SUB)
      for (const sx of SUB) {
        const x = ((col + sx) / COLS) * 100 - 50;
        const y = ((row + sy) / ROWS) * 100 - 50;
        const r = Math.hypot(x, y);
        if (r < RING - RING_HALF || r > TIP) continue;
        cellOf.push(i);
        radius.push(r);
        angle.push(Math.atan2(x, -y)); // clockwise from the top
      }
  }
  const at = Uint16Array.from(cellOf);
  const rad = Float32Array.from(radius);
  const ang = Float32Array.from(angle);

  // Per cell: samples on the ring, samples on a blade, and their summed light.
  const ring = new Uint8Array(cells);
  const hits = new Uint8Array(cells);
  const glow = new Float32Array(cells);
  const reach = new Float32Array(8);
  const sides = new Float32Array(16);

  return (t, env) => {
    const spin = (1 - easeOut(t / OPEN)) * -0.9 + turned(t);
    const ringHalf = RING_HALF * easeOut(t / 0.5);
    const light = -0.8 + t * 0.2;
    for (let k = 0; k < 8; k++) {
      reach[k] = Math.max(0.001, easeOut((t - k * 0.07) / (OPEN - 0.5)));
      // Each half of a blade's fold faces its own way.
      sides[k * 2] = 0.5 + 0.5 * Math.cos(k * STEP + spin - 0.95 - light);
      sides[k * 2 + 1] = 0.5 + 0.5 * Math.cos(k * STEP + spin + 0.95 - light);
    }
    ring.fill(0);
    hits.fill(0);
    glow.fill(0);
    for (let n = 0; n < at.length; n++) {
      const r = rad[n];
      if (Math.abs(r - RING) < ringHalf) {
        ring[at[n]]++;
        continue;
      }
      if (r < ROOT) continue;
      // Fold the angle into one blade's wedge.
      const a = ang[n] - spin;
      const turn = Math.round(a / STEP);
      const off = a - turn * STEP;
      const k = ((turn % 8) + 8) % 8;
      const along = ROOT + (r - ROOT) / reach[k];
      if (along >= TIP) continue;
      if (Math.abs(off) * r > WIDTH[Math.round(along * 10)] * Math.min(1, reach[k] + 0.3)) continue;
      hits[at[n]]++;
      glow[at[n]] += sides[off < 0 ? k * 2 : k * 2 + 1];
    }
    let out = "";
    for (let i = 0; i < cells; i++) {
      if (i && i % COLS === 0) out += "\n";
      if (ring[i] > 1 && ring[i] >= hits[i]) {
        out += RAMP[Math.min(9, 4 + Math.round((ring[i] / SAMPLES) * 5))];
        if (env?.color) env.color[i] = 4;
      } else if (hits[i] > 1) {
        const lit = glow[i] / hits[i]; // 0 shadow, 1 full light
        const v = (0.55 + 0.45 * lit) * (0.45 + 0.55 * (hits[i] / SAMPLES));
        out += RAMP[Math.max(1, Math.min(9, Math.round(v * 9)))];
        if (env?.color) env.color[i] = Math.min(3, Math.floor(lit * 4));
      } else {
        out += " ";
      }
    }
    return out;
  };
}
