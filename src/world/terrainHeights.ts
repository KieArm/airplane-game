import type { HeightField } from './heightField';
import { SEA_LEVEL } from './worldConfig';

// The island's terrain heights on a dense, regular grid: sampled from the island's shape,
// smoothed, then given small procedural ridges (strongest on steep rock, none at the waterline).
// Pure number crunching with no three.js, so it runs in the island-building worker.

/** Heights per side of the grid. */
export const TERRAIN_RESOLUTION = 512;
const SMOOTHING_PASSES = 2;
const RIDGE_SCALE = 1 / 45;
const MAX_RIDGE_HEIGHT = 28;
const FLAT_DETAIL_HEIGHT = 2.5;

function hash(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function valueNoise(x: number, y: number): number {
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

/** Ridged multi-octave noise, 0..~1: sharp crests like eroded rock. */
function ridges(x: number, y: number): number {
  let sum = 0;
  let amplitude = 0.55;
  let frequency = 1;
  for (let octave = 0; octave < 5; octave++) {
    const n = 1 - Math.abs(valueNoise(x * frequency, y * frequency) * 2 - 1);
    sum += n * n * amplitude;
    frequency *= 2.1;
    amplitude *= 0.5;
  }
  return sum;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

function blur(heights: Float32Array<ArrayBuffer>, size: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(heights.length);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let sum = 0;
      let weight = 0;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const ii = Math.min(Math.max(i + di, 0), size - 1);
          const jj = Math.min(Math.max(j + dj, 0), size - 1);
          const w = (di === 0 ? 2 : 1) * (dj === 0 ? 2 : 1);
          sum += heights[jj * size + ii] * w;
          weight += w;
        }
      }
      out[j * size + i] = sum / weight;
    }
  }
  return out;
}

/** Terrain heights, row-major in z rows, over the source's bounds. */
export function computeTerrainHeights(source: HeightField): Float32Array<ArrayBuffer> {
  const { minX, maxX, minZ, maxZ } = source.bounds;
  const cellX = (maxX - minX) / (TERRAIN_RESOLUTION - 1);
  const cellZ = (maxZ - minZ) / (TERRAIN_RESOLUTION - 1);

  let heights = new Float32Array(TERRAIN_RESOLUTION * TERRAIN_RESOLUTION);
  for (let j = 0; j < TERRAIN_RESOLUTION; j++) {
    for (let i = 0; i < TERRAIN_RESOLUTION; i++) {
      heights[j * TERRAIN_RESOLUTION + i] = source.sample(minX + i * cellX, minZ + j * cellZ) ?? SEA_LEVEL - 30;
    }
  }
  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) heights = blur(heights, TERRAIN_RESOLUTION);

  const detailed = new Float32Array(heights.length);
  for (let j = 0; j < TERRAIN_RESOLUTION; j++) {
    for (let i = 0; i < TERRAIN_RESOLUTION; i++) {
      const k = j * TERRAIN_RESOLUTION + i;
      const h = heights[k];
      const left = heights[j * TERRAIN_RESOLUTION + Math.max(i - 1, 0)];
      const right = heights[j * TERRAIN_RESOLUTION + Math.min(i + 1, TERRAIN_RESOLUTION - 1)];
      const down = heights[Math.max(j - 1, 0) * TERRAIN_RESOLUTION + i];
      const up = heights[Math.min(j + 1, TERRAIN_RESOLUTION - 1) * TERRAIN_RESOLUTION + i];
      const slope = Math.hypot((right - left) / (2 * cellX), (up - down) / (2 * cellZ));

      const x = minX + i * cellX;
      const z = minZ + j * cellZ;
      const steepness = smoothstep(0.25, 0.9, slope);
      const amplitude = FLAT_DETAIL_HEIGHT + (MAX_RIDGE_HEIGHT - FLAT_DETAIL_HEIGHT) * steepness;
      // No extra relief near the waterline, so the coastline stays where it was shaped.
      const aboveSea = smoothstep(SEA_LEVEL + 2, SEA_LEVEL + 25, h);
      detailed[k] = h + (ridges(x * RIDGE_SCALE, z * RIDGE_SCALE) - 0.35) * amplitude * aboveSea;
    }
  }

  return detailed;
}
