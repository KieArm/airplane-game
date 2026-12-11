import { Vector3 } from 'three';
import type { Rng } from '../game/random';
import { randomBetween } from '../game/random';
import { groundHeight } from './ground';
import { ISLAND_HALF_SIZE } from './worldConfig';

/** Rings and targets stay this far inside the island's edge. */
const SPAWN_MARGIN = 200;

export function randomIslandPoint(rng: Rng): Vector3 {
  const extent = ISLAND_HALF_SIZE - SPAWN_MARGIN;
  const x = randomBetween(rng, -extent, extent);
  const z = randomBetween(rng, -extent, extent);
  return new Vector3(x, groundHeight(x, z), z);
}
