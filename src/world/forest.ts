import type { HeightField } from './heightField';
import { fbm } from './noise2d';
import { createRng } from '../game/random';
import type { Quality } from '../store/settings';

// Where the island's trees grow: in clusters on low, gentle ground, kept back from the water and
// off the bare high rock. Always the same forest (fixed seed), like the island itself.

/** Attempts to place a tree; most land where trees can't grow and are skipped. */
const CANDIDATES = 110000;
/** Trees grow between these heights, metres (thinning out towards the top). */
const MIN_HEIGHT = 6;
const MAX_HEIGHT = 170;
/** Steepest ground a tree grows on: rise over run. */
const MAX_SLOPE = 0.6;
/** Noise above this is forest, below it open snow; higher means smaller, fewer clusters. */
const CLUSTER_THRESHOLD = 0.57;
const CLUSTER_SCALE = 1 / 260;
/** Distance either side used to measure the slope, metres. */
const SLOPE_STEP = 6;
const MIN_SCALE = 0.75;
const MAX_SCALE = 1.35;
/** Height of the tree model at scale 1, metres (its top tier's tip, in treeGeometry.ts). */
export const TREE_MODEL_HEIGHT = 11.4;
/** Low quality draws this share of the trees (the list is random, so the forest thins evenly). */
const LOW_QUALITY_SHARE = 0.5;

export interface TreePlacement {
  x: number;
  y: number;
  z: number;
  /** Size relative to the tree model (TREE_MODEL_HEIGHT tall at 1). */
  scale: number;
  /** Turn about the vertical axis, radians. */
  rotation: number;
}

function slopeAt(field: HeightField, x: number, z: number): number {
  const east = field.sample(x + SLOPE_STEP, z) ?? 0;
  const west = field.sample(x - SLOPE_STEP, z) ?? 0;
  const north = field.sample(x, z + SLOPE_STEP) ?? 0;
  const south = field.sample(x, z - SLOPE_STEP) ?? 0;
  return Math.hypot(east - west, north - south) / (2 * SLOPE_STEP);
}

/**
 * Tree positions over the island, in random order: drawing only the first part of the list
 * thins the whole forest evenly.
 */
export function placeTrees(field: HeightField): TreePlacement[] {
  const rng = createRng('forest');
  const { minX, maxX, minZ, maxZ } = field.bounds;
  const trees: TreePlacement[] = [];
  for (let n = 0; n < CANDIDATES; n++) {
    const x = minX + rng() * (maxX - minX);
    const z = minZ + rng() * (maxZ - minZ);
    // Draw every random number up front, so skipping a candidate doesn't shift the ones after it.
    const keep = rng();
    const scale = MIN_SCALE + rng() * (MAX_SCALE - MIN_SCALE);
    const rotation = rng() * Math.PI * 2;

    const y = field.sample(x, z);
    if (y === null || y < MIN_HEIGHT || y > MAX_HEIGHT) continue;
    if (fbm(x * CLUSTER_SCALE + 40.2, z * CLUSTER_SCALE - 17.9, 4) < CLUSTER_THRESHOLD) continue;
    if (slopeAt(field, x, z) > MAX_SLOPE) continue;
    // Thin out towards the tree line.
    if (keep > 1 - (y - MIN_HEIGHT) / (MAX_HEIGHT - MIN_HEIGHT)) continue;
    // Sunk a little so trees on a slope don't float on their downhill side.
    trees.push({ x, y: y - 1, z, scale, rotation });
  }
  return trees;
}

/** The trees drawn at a quality setting; collision uses the same ones, so none are invisible. */
export function visibleTrees(trees: readonly TreePlacement[], quality: Quality): readonly TreePlacement[] {
  return quality === 'low' ? trees.slice(0, Math.floor(trees.length * LOW_QUALITY_SHARE)) : trees;
}
