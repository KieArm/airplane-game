import type { HeightField } from './heightField';
import { SEA_LEVEL } from './worldConfig';

let terrain: HeightField | null = null;

export function setTerrainHeightField(field: HeightField | null): void {
  terrain = field;
}

/** Height of whatever is solid below this point: terrain, or the sea outside/below it. */
export function groundHeight(x: number, z: number): number {
  const h = terrain?.sample(x, z) ?? null;
  return h === null ? SEA_LEVEL : Math.max(h, SEA_LEVEL);
}
