import { DataTexture, LinearFilter, RGBAFormat } from 'three';
import type { HeightBounds, HeightField } from './heightField';

/** Matches the terrain grid: finer would only interpolate the same heights. */
const RESOLUTION = 512;
/** First step towards the sun, metres; later steps grow with distance (far ridges are broad). */
const SHADOW_STEP = 6;
const SHADOW_STEP_GROWTH = 0.06;
const SHADOW_DISTANCE = 2500;
/** Height in metres the terrain must rise above the sun ray for a full shadow (soft edges). */
const SHADOW_SOFTNESS = 8;
const OCCLUSION_RADIUS = 45;
const OCCLUSION_DEPTH = 70;

export interface TerrainBake {
  /** R = sun visibility (0 in a mountain's shadow), G = ambient occlusion (darker in valleys). */
  texture: DataTexture;
  /** World x/z extent the texture covers: minX, minZ, width, depth. */
  bounds: [number, number, number, number];
}

/** A direction as plain numbers, so the bake can run in a worker without three.js. */
export interface Direction {
  x: number;
  y: number;
  z: number;
}

/**
 * Bakes mountain shadows and valley occlusion over the island, by marching towards the sun
 * through the heightmap: RGBA texels, R = sun visibility, G = ambient occlusion. Runs in the
 * island-building worker; terrainLightingTexture turns the result into a texture.
 */
export function bakeTerrainLightingData(field: HeightField, sunDirection: Direction): Uint8Array<ArrayBuffer> {
  const { minX, maxX, minZ, maxZ } = field.bounds;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const data = new Uint8Array(RESOLUTION * RESOLUTION * 4);

  // Once a sun ray climbs above the highest point it can't be blocked, so marching can stop.
  let highest = -Infinity;
  for (let j = 0; j < 64; j++) {
    for (let i = 0; i < 64; i++) highest = Math.max(highest, field.sample(minX + (i / 63) * width, minZ + (j / 63) * depth) ?? -Infinity);
  }
  highest += 20;

  for (let j = 0; j < RESOLUTION; j++) {
    const z = minZ + ((j + 0.5) / RESOLUTION) * depth;
    for (let i = 0; i < RESOLUTION; i++) {
      const x = minX + ((i + 0.5) / RESOLUTION) * width;
      const y = field.sample(x, z) ?? 0;

      let visibility = 1;
      for (let d = SHADOW_STEP; d < SHADOW_DISTANCE && visibility > 0; d += SHADOW_STEP + d * SHADOW_STEP_GROWTH) {
        const rayHeight = y + 1 + sunDirection.y * d;
        if (rayHeight > highest) break;
        const h = field.sample(x + sunDirection.x * d, z + sunDirection.z * d);
        if (h === null) break;
        const above = h - rayHeight;
        if (above > 0) visibility = Math.min(visibility, 1 - Math.min(above / SHADOW_SOFTNESS, 1));
      }

      let around = 0;
      let samples = 0;
      for (let k = 0; k < 8; k++) {
        const angle = (k / 8) * Math.PI * 2;
        const h = field.sample(x + Math.cos(angle) * OCCLUSION_RADIUS, z + Math.sin(angle) * OCCLUSION_RADIUS);
        if (h !== null) {
          around += h;
          samples++;
        }
      }
      const sunken = samples > 0 ? around / samples - y : 0;
      const occlusion = 1 - Math.min(Math.max(sunken / OCCLUSION_DEPTH, 0), 1) * 0.6;

      const k = (j * RESOLUTION + i) * 4;
      data[k] = visibility * 255;
      data[k + 1] = occlusion * 255;
      data[k + 3] = 255;
    }
  }

  return data;
}

/**
 * The baked lighting as a texture over the island's bounds. Sampled per pixel by the terrain
 * material, so shadow edges stay smooth however big the terrain's triangles are.
 */
export function terrainLightingTexture(data: Uint8Array<ArrayBuffer>, bounds: HeightBounds): TerrainBake {
  const { minX, maxX, minZ, maxZ } = bounds;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const texture = new DataTexture(data, RESOLUTION, RESOLUTION, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, bounds: [minX, minZ, width, depth] };
}
