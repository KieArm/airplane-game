// Smooth 2D value noise for laying out the world (island shape, forests). Deterministic: the
// same coordinates always give the same value, so the world is the same on every load.

/** Shifts the hash so this noise doesn't repeat the terrain mesh's own detail noise. */
const SEED = 7.31;

function hash(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7 + SEED * 74.7) * 43758.5453;
  return h - Math.floor(h);
}

/** Noise between 0 and 1 that varies smoothly over about one unit. */
export function valueNoise(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0);
  const b = hash(x0 + 1, y0);
  const c = hash(x0, y0 + 1);
  const d = hash(x0 + 1, y0 + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Smooth multi-octave noise, about 0..1. */
export function fbm(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let total = 0;
  for (let octave = 0; octave < octaves; octave++) {
    sum += valueNoise(x * frequency, y * frequency) * amplitude;
    total += amplitude;
    frequency *= 2.03;
    amplitude *= 0.5;
  }
  return sum / total;
}
