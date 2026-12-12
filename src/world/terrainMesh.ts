import { BufferAttribute, BufferGeometry } from 'three';
import type { HeightBounds, HeightField } from './heightField';
import { createGridHeightField } from './heightField';
import { TERRAIN_RESOLUTION } from './terrainHeights';

// Builds the island's meshes from its terrain heights (computed by terrainHeights.ts, in the
// island-building worker): the full grid, plus coarser copies for low quality and far islands.

export interface DetailedTerrain {
  /** Collision and baking use this, so they match the mesh exactly. */
  field: HeightField;
  geometry: BufferGeometry;
  /** Half-resolution copy for low graphics quality (a quarter of the triangles). */
  mediumDetailGeometry: BufferGeometry;
  /** Quarter-resolution copy for the far-away islands. */
  lowDetailGeometry: BufferGeometry;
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

/** The terrain's height field and meshes, from heights computed by computeTerrainHeights. */
export function terrainFromHeights(heights: Float32Array, bounds: HeightBounds): DetailedTerrain {
  const field = createGridHeightField(heights, TERRAIN_RESOLUTION, bounds);
  return {
    field,
    geometry: gridGeometry(heights, TERRAIN_RESOLUTION, 1, field),
    mediumDetailGeometry: gridGeometry(heights, TERRAIN_RESOLUTION, 2, field),
    lowDetailGeometry: gridGeometry(heights, TERRAIN_RESOLUTION, 4, field),
  };
}
