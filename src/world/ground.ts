import type { HeightField } from './heightField';
import { icebergHeight } from './icebergs';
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
