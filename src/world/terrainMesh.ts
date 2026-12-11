import { BufferAttribute, BufferGeometry } from 'three';
import type { HeightField } from './heightField';
import { createGridHeightField } from './heightField';
import { SEA_LEVEL } from './worldConfig';

// The island model's triangles are 20-40 m across, which looks blocky up close. This rebuilds it
// as a dense, regular grid: sampled from the model's heightmap, smoothed to remove the old
// triangle creases, then given procedural ridges (strongest on steep rock, none at the waterline).

const RESOLUTION = 512;
const SMOOTHING_PASSES = 2;
const RIDGE_SCALE = 1 / 45;
const MAX_RIDGE_HEIGHT = 28;
const FLAT_DETAIL_HEIGHT = 2.5;

export interface DetailedTerrain {
  /** Collision and baking use this, so they match the mesh exactly. */
  field: HeightField;
  geometry: BufferGeometry;
  /** Half-resolution copy for low graphics quality (a quarter of the triangles). */
  mediumDetailGeometry: BufferGeometry;
  /** Quarter-resolution copy for the far-away islands. */
  lowDetailGeometry: BufferGeometry;
}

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

function gridGeometry(heights: Float32Array, size: number, step: number, field: HeightField): BufferGeometry {
  const { minX, maxX, minZ, maxZ } = field.bounds;
  const count = Math.floor((size - 1) / step) + 1;
  const positions = new Float32Array(count * count * 3);
  for (let j = 0; j < count; j++) {
    for (let i = 0; i < count; i++) {
      const gi = Math.min(i * step, size - 1);
      const gj = Math.min(j * step, size - 1);
      const k = (j * count + i) * 3;
      positions[k] = minX + (gi / (size - 1)) * (maxX - minX);
      positions[k + 1] = heights[gj * size + gi];
      positions[k + 2] = minZ + (gj / (size - 1)) * (maxZ - minZ);
    }
  }
  const indices = new Uint32Array((count - 1) * (count - 1) * 6);
  let n = 0;
  for (let j = 0; j < count - 1; j++) {
    for (let i = 0; i < count - 1; i++) {
      const a = j * count + i;
      const b = a + 1;
      const c = a + count;
      const d = c + 1;
      indices.set([a, c, b, b, c, d], n);
      n += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function buildDetailedTerrain(source: HeightField): DetailedTerrain {
  const { minX, maxX, minZ, maxZ } = source.bounds;
  const cellX = (maxX - minX) / (RESOLUTION - 1);
  const cellZ = (maxZ - minZ) / (RESOLUTION - 1);

  let heights = new Float32Array(RESOLUTION * RESOLUTION);
  for (let j = 0; j < RESOLUTION; j++) {
    for (let i = 0; i < RESOLUTION; i++) {
      heights[j * RESOLUTION + i] = source.sample(minX + i * cellX, minZ + j * cellZ) ?? SEA_LEVEL - 30;
    }
  }
  for (let pass = 0; pass < SMOOTHING_PASSES; pass++) heights = blur(heights, RESOLUTION);

  const detailed = new Float32Array(heights.length);
  for (let j = 0; j < RESOLUTION; j++) {
    for (let i = 0; i < RESOLUTION; i++) {
      const k = j * RESOLUTION + i;
      const h = heights[k];
      const left = heights[j * RESOLUTION + Math.max(i - 1, 0)];
      const right = heights[j * RESOLUTION + Math.min(i + 1, RESOLUTION - 1)];
      const down = heights[Math.max(j - 1, 0) * RESOLUTION + i];
      const up = heights[Math.min(j + 1, RESOLUTION - 1) * RESOLUTION + i];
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

  const field = createGridHeightField(detailed, RESOLUTION, source.bounds);
  return {
    field,
    geometry: gridGeometry(detailed, RESOLUTION, 1, field),
    mediumDetailGeometry: gridGeometry(detailed, RESOLUTION, 2, field),
    lowDetailGeometry: gridGeometry(detailed, RESOLUTION, 4, field),
  };
}
