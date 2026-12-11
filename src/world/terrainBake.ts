import { DataTexture, LinearFilter, RGBAFormat, Vector3 } from 'three';
import type { HeightField } from './heightField';

const RESOLUTION = 512;
const SHADOW_STEP = 8;
const SHADOW_DISTANCE = 2500;
/** Height in metres the terrain must rise above the sun ray for a full shadow (soft edges). */
const SHADOW_SOFTNESS = 20;
const OCCLUSION_RADIUS = 45;
const OCCLUSION_DEPTH = 70;
/** Spacing of the height samples used for the smooth normals, metres. */
const NORMAL_STEP = 6;

export interface TerrainBake {
  /**
   * R = sun visibility (0 in a mountain's shadow), G = ambient occlusion (darker in valleys),
   * B/A = the smooth surface normal's x/z (y is rebuilt in the shader), remapped to 0..1.
   */
  texture: DataTexture;
  /** World x/z extent the texture covers: minX, minZ, width, depth. */
  bounds: [number, number, number, number];
}

/**
 * Bakes mountain shadows, valley occlusion and smooth normals into a texture over the island, by marching
 * towards the sun through the heightmap. Sampled per pixel by the terrain material, so shadow
 * edges stay smooth however big the terrain's triangles are.
 */
export function bakeTerrainLighting(field: HeightField, sunDirection: Vector3): TerrainBake {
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
      for (let d = SHADOW_STEP; d < SHADOW_DISTANCE && visibility > 0; d += SHADOW_STEP) {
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

      // Smooth normal from the heightmap: the mesh's own normals are faceted by its large triangles.
      const dx = ((field.sample(x + NORMAL_STEP, z) ?? y) - (field.sample(x - NORMAL_STEP, z) ?? y)) / (2 * NORMAL_STEP);
      const dz = ((field.sample(x, z + NORMAL_STEP) ?? y) - (field.sample(x, z - NORMAL_STEP) ?? y)) / (2 * NORMAL_STEP);
      const length = Math.hypot(dx, 1, dz);

      const k = (j * RESOLUTION + i) * 4;
      data[k] = visibility * 255;
      data[k + 1] = occlusion * 255;
      data[k + 2] = (-dx / length * 0.5 + 0.5) * 255;
      data[k + 3] = (-dz / length * 0.5 + 0.5) * 255;
    }
  }

  const texture = new DataTexture(data, RESOLUTION, RESOLUTION, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, bounds: [minX, minZ, width, depth] };
}
