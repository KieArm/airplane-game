import type { HeightField } from './heightField';
import { createGridHeightField } from './heightField';
import { SEA_LEVEL } from './worldConfig';

// The island's large-scale shape, made in code: a wobbly coastline, rolling lowland, a ridged
// mountain range along a diagonal spine and one tall peak. The terrain mesh adds the small
// rocky detail on top. Always the same island (fixed seed), about 3 km across.

/** Half the width of the area the island is built over, metres. */
const EXTENT = 1500;
/**
 * Heights are worked out on this grid (about 12 m apart) and interpolated between: the finest
 * noise here is about 33 m across and the terrain mesh smooths it anyway, so a finer grid would
 * only make loading slower.
 */
const RESOLUTION = 256;
/** Seabed depth just off the coast, metres below sea level. */
const SEABED_DEPTH = 30;
/** Where the coast falls away, as a fraction of the way from the centre to the edge. */
const COAST_INNER = 0.6;
const COAST_OUTER = 0.86;
/** How far the coastline wanders in and out, as a fraction of the radius. */
const COAST_WOBBLE = 0.22;
const LOWLAND_HEIGHT = 12;
const HILL_HEIGHT = 45;
/** Lower ridges over the whole island, so the lowland is rugged too. */
const FOOTHILL_HEIGHT = 110;
const RANGE_HEIGHT = 290;
/** The mountain range follows this line, metres. */
const SPINE_START = { x: -800, z: -450 };
const SPINE_END = { x: 650, z: 550 };
const SPINE_WIDTH = 850;
const PEAK = { x: 420, z: 380, height: 150, radius: 220 };
const SEED = 7.31;

function hash(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7 + SEED * 74.7) * 43758.5453;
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

/** Smooth multi-octave noise, about 0..1. */
function fbm(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let total = 0;
  for (let octave = 0; octave < octaves; octave++) {
    sum += valueNoise(x * frequency, y * frequency) * amplitude;
    total += amplitude;
    frequency *= 2.03;
    amplitude *= 0.5;
  }
  return sum / total;
}

/** Ridged multi-octave noise, about 0..1: sharp crests, like mountain ridges. */
function ridged(x: number, y: number, octaves: number): number {
  let sum = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let total = 0;
  let weight = 1;
  for (let octave = 0; octave < octaves; octave++) {
    let n = 1 - Math.abs(valueNoise(x * frequency, y * frequency) * 2 - 1);
    n *= n;
    // Finer ridges only where the coarser ones are high: detail gathers on the crests.
    sum += n * amplitude * weight;
    total += amplitude;
    weight = Math.min(1, n * 1.5);
    frequency *= 2.1;
    amplitude *= 0.5;
  }
  return sum / total;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/** Distance from a point to the mountain range's spine, metres. */
function distanceToSpine(x: number, z: number): number {
  const dx = SPINE_END.x - SPINE_START.x;
  const dz = SPINE_END.z - SPINE_START.z;
  const t = Math.min(Math.max(((x - SPINE_START.x) * dx + (z - SPINE_START.z) * dz) / (dx * dx + dz * dz), 0), 1);
  return Math.hypot(x - (SPINE_START.x + dx * t), z - (SPINE_START.z + dz * t));
}

/** Ground height at a world x/z, metres. */
function islandHeight(x: number, z: number): number {
  // Coastline: a rounded square whose edge wanders in and out (bays and headlands).
  const nx = x / EXTENT;
  const nz = z / EXTENT;
  const radius = Math.pow(Math.pow(Math.abs(nx), 2.4) + Math.pow(Math.abs(nz), 2.4), 1 / 2.4);
  const wobble = (fbm(x / 1100 + 11.3, z / 1100 - 4.2, 5) - 0.5) * 2 * COAST_WOBBLE;
  const land = 1 - smoothstep(COAST_INNER + wobble, COAST_OUTER + wobble, radius);
  const seabed = SEA_LEVEL - SEABED_DEPTH * (1 - land);
  // Open sea (over half the area): nothing else to add, and skipping it shortens loading.
  if (land === 0) return seabed;

  // Warp the coordinates by low-frequency noise so nothing lines up with the axes.
  const wx = x + (fbm(x / 900 + 3.1, z / 900, 3) - 0.5) * 500;
  const wz = z + (fbm(x / 900, z / 900 + 8.7, 3) - 0.5) * 500;

  const hills = LOWLAND_HEIGHT + HILL_HEIGHT * fbm(wx / 500, wz / 500, 4);
  const range = smoothstep(SPINE_WIDTH, 0, distanceToSpine(wx, wz));
  const crests = ridged(wx / 650, wz / 650, 5);
  const mountains = RANGE_HEIGHT * range * Math.pow(crests, 1.8) + FOOTHILL_HEIGHT * Math.pow(crests, 2.2);
  const peakFalloff = Math.exp(-((x - PEAK.x) ** 2 + (z - PEAK.z) ** 2) / (PEAK.radius * PEAK.radius));
  const peak = peakFalloff < 1e-4 ? 0 : PEAK.height * peakFalloff * (0.75 + 0.5 * ridged(x / 300, z / 300, 3));

  // Across the coastal band the seabed shelves up to sea level, then the lowland rises gently out
  // of the water and the mountains a little further in, so the shore is a slope, not a cliff.
  const shore = smoothstep(0.3, 1, land);
  const inland = smoothstep(0.2, 0.8, land);
  return seabed + hills * shore + (mountains + peak) * inland;
}

/** The island as a height field; the terrain mesh samples it on its own, finer grid. */
export function createIslandShape(): HeightField {
  const heights = new Float32Array(RESOLUTION * RESOLUTION);
  const cell = (2 * EXTENT) / (RESOLUTION - 1);
  for (let j = 0; j < RESOLUTION; j++) {
    for (let i = 0; i < RESOLUTION; i++) heights[j * RESOLUTION + i] = islandHeight(-EXTENT + i * cell, -EXTENT + j * cell);
  }
  return createGridHeightField(heights, RESOLUTION, { minX: -EXTENT, maxX: EXTENT, minZ: -EXTENT, maxZ: EXTENT });
}
