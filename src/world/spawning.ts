import { Vector3 } from 'three';
import type { Rng } from '../game/random';
import { randomBetween } from '../game/random';
import { groundHeight } from './ground';
import { ISLAND_HALF_SIZE, SEA_LEVEL } from './worldConfig';

/** Rings and targets stay this far inside the island's edge. */
const SPAWN_MARGIN = 200;

export function randomIslandPoint(rng: Rng): Vector3 {
  const extent = ISLAND_HALF_SIZE - SPAWN_MARGIN;
  const x = randomBetween(rng, -extent, extent);
  const z = randomBetween(rng, -extent, extent);
  return new Vector3(x, groundHeight(x, z), z);
}

/** True when the ground here is dry land and roughly level (for parking a tank on it). */
export function isFlatLand(x: number, z: number, maxSlope = 0.25): boolean {
  const h = groundHeight(x, z);
  if (h < SEA_LEVEL + 3) return false;
  const step = 6;
  const dx = Math.abs(groundHeight(x + step, z) - groundHeight(x - step, z)) / (2 * step);
  const dz = Math.abs(groundHeight(x, z + step) - groundHeight(x, z - step)) / (2 * step);
  return Math.max(dx, dz) < maxSlope;
}
