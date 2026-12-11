import { createRng, randomBetween } from '../game/random';

// Icebergs scattered in the sea between the coast and the play boundary. The layout is fixed
// (its own seed), and each berg also counts as solid ground for crashes and the camera.

/** The three berg shapes in icebergs.glb: footprint radius and height above water at scale 1. */
export const ICEBERG_SHAPES = [
  { radius: 24, height: 40.7 },
  { radius: 50.4, height: 12.5 },
  { radius: 15.7, height: 14.2 },
] as const;

export interface Iceberg {
  shape: number;
  x: number;
  z: number;
  scale: number;
  /** Turn around its vertical axis, radians. */
  rotation: number;
}

const COUNT = 16;
const MIN_DISTANCE = 1750;
const MAX_DISTANCE = 2450;

function createIcebergs(): Iceberg[] {
  const rng = createRng('icebergs');
  return Array.from({ length: COUNT }, (_, i) => {
    const angle = (i / COUNT) * Math.PI * 2 + randomBetween(rng, -0.15, 0.15);
    const distance = randomBetween(rng, MIN_DISTANCE, MAX_DISTANCE);
    return {
      shape: Math.floor(rng() * ICEBERG_SHAPES.length),
      x: Math.sin(angle) * distance,
      z: Math.cos(angle) * distance,
      scale: randomBetween(rng, 0.7, 1.4),
      rotation: randomBetween(rng, 0, Math.PI * 2),
    };
  });
}

export const icebergs: Iceberg[] = createIcebergs();

/**
 * Height of the iceberg surface at x/z, or null if no berg is there. Each berg is treated as a
 * rounded mound slightly smaller than its mesh, which is close enough for crashing into one.
 */
export function icebergHeight(x: number, z: number): number | null {
  let highest: number | null = null;
  for (const berg of icebergs) {
    const shape = ICEBERG_SHAPES[berg.shape];
    const radius = shape.radius * berg.scale * 0.85;
    const dx = x - berg.x;
    const dz = z - berg.z;
    const d2 = (dx * dx + dz * dz) / (radius * radius);
    if (d2 >= 1) continue;
    const h = shape.height * berg.scale * Math.sqrt(1 - d2);
    highest = highest === null ? h : Math.max(highest, h);
  }
  return highest;
}
