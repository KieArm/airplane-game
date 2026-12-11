// Seeded random numbers, so a seed always produces the same course. The default seed is today's
// date (a daily course everyone shares); `?seed=anything` in the URL overrides it.

export type Rng = () => number;

/** mulberry32: tiny, fast, good enough for game layout. */
function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function todayLabel(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** The seed for this page load: the URL's `seed` parameter, or today's date. */
export function courseSeed(): string {
  return new URLSearchParams(window.location.search).get('seed') || todayLabel();
}

export function createRng(seed: string): Rng {
  return mulberry32(hashString(seed));
}

export function randomBetween(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}
