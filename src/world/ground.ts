import type { HeightField } from './heightField';
import { icebergHeight } from './icebergs';
import { treeHeight } from './treeObstacles';
import { SEA_LEVEL } from './worldConfig';

let terrain: HeightField | null = null;

export function setTerrainHeightField(field: HeightField | null): void {
  terrain = field;
}

/** Height of whatever is solid below this point: terrain, an iceberg, or the sea. */
export function groundHeight(x: number, z: number): number {
  const land = terrain?.sample(x, z) ?? null;
  const berg = icebergHeight(x, z);
  return Math.max(land ?? SEA_LEVEL, berg ?? SEA_LEVEL, SEA_LEVEL);
}

/**
 * Like groundHeight, but trees count too: for what should hit a tree (the plane, bullets). The
 * camera and anything resting on the ground use groundHeight, so they don't hop over every tree.
 * `treeReach` is how far to each side a tree still counts, for something wider than a point.
 */
export function solidHeight(x: number, z: number, treeReach = 0): number {
  return Math.max(groundHeight(x, z), treeHeight(x, z, treeReach) ?? -Infinity);
}
