import { DataTexture, LinearFilter, RedFormat } from 'three';
import type { HeightField } from './heightField';
import { SEA_LEVEL } from './worldConfig';

const RESOLUTION = 256;
/** Water deeper than this is fully "deep" in colour, metres. */
const FULL_DEPTH = 40;
/** How far beyond the heightmap's edge the texture extends (the sea outside is deep). */
const MARGIN = 0.15;
/**
 * The seabed shelves off to full depth over this band, as a fraction of the way from the centre
 * to the texture's edge, so it matches the deep sea outside without a visible edge.
 */
const SHELF_START = 0.78;
const SHELF_END = 0.98;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

export interface SeaDepth {
  /** R = water depth 0 (shore) .. 1 (deep). */
  texture: DataTexture;
  /** World x/z extent covered: minX, minZ, width, depth. */
  bounds: [number, number, number, number];
}

/** Bakes how deep the sea is around the island, for shallow-water colour and shoreline foam. */
export function bakeSeaDepth(field: HeightField): SeaDepth {
  const { minX, maxX, minZ, maxZ } = field.bounds;
  const width = (maxX - minX) * (1 + 2 * MARGIN);
  const depth = (maxZ - minZ) * (1 + 2 * MARGIN);
  const originX = minX - (maxX - minX) * MARGIN;
  const originZ = minZ - (maxZ - minZ) * MARGIN;
  const data = new Uint8Array(RESOLUTION * RESOLUTION);

  for (let j = 0; j < RESOLUTION; j++) {
    for (let i = 0; i < RESOLUTION; i++) {
      const x = originX + ((i + 0.5) / RESOLUTION) * width;
      const z = originZ + ((j + 0.5) / RESOLUTION) * depth;
      const ground = field.sample(x, z);
      const waterDepth = ground === null ? FULL_DEPTH : SEA_LEVEL - ground;
      const nearDepth = Math.min(Math.max(waterDepth / FULL_DEPTH, 0), 1);
      // Distance from the centre on a rounded square, 1 at the middle of each edge.
      const u = ((i + 0.5) / RESOLUTION) * 2 - 1;
      const v = ((j + 0.5) / RESOLUTION) * 2 - 1;
      const shelf = smoothstep(SHELF_START, SHELF_END, Math.pow(u ** 4 + v ** 4, 0.25));
      data[j * RESOLUTION + i] = (nearDepth + (1 - nearDepth) * shelf) * 255;
    }
  }

  const texture = new DataTexture(data, RESOLUTION, RESOLUTION, RedFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, bounds: [originX, originZ, width, depth] };
}
