import type { BufferGeometry, Matrix4 } from 'three';
import { Vector3 } from 'three';

/**
 * Terrain height sampled on a regular grid, built once from the terrain mesh. Sampling is O(1),
 * so collision, camera and spawning can query it every frame without raycasting 50k triangles.
 */
export interface HeightBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface HeightField {
  /** World-space x/z extent the field covers. */
  bounds: HeightBounds;
  /** Ground height at a world x/z, or null outside the grid. */
  sample(x: number, z: number): number | null;
}

export function buildHeightField(geometry: BufferGeometry, transform: Matrix4, resolution: number): HeightField {
  const positions = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const vertices: Vector3[] = [];
  for (let i = 0; i < positions.count; i++) {
    vertices.push(new Vector3().fromBufferAttribute(positions, i).applyMatrix4(transform));
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const v of vertices) {
    minX = Math.min(minX, v.x);
    maxX = Math.max(maxX, v.x);
    minZ = Math.min(minZ, v.z);
    maxZ = Math.max(maxZ, v.z);
  }

  const cellX = (maxX - minX) / (resolution - 1);
  const cellZ = (maxZ - minZ) / (resolution - 1);
  const heights = new Float32Array(resolution * resolution).fill(-Infinity);

  const triangleCount = index ? index.count / 3 : vertices.length / 3;
  const vertexAt = (corner: number): Vector3 => vertices[index ? index.getX(corner) : corner];

  for (let t = 0; t < triangleCount; t++) {
    rasteriseTriangle(vertexAt(t * 3), vertexAt(t * 3 + 1), vertexAt(t * 3 + 2));
  }

  // Writes the triangle's height into every grid point it covers (keeping the highest).
  function rasteriseTriangle(a: Vector3, b: Vector3, c: Vector3): void {
    const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x, c.x) - minX) / cellX));
    const i1 = Math.min(resolution - 1, Math.ceil((Math.max(a.x, b.x, c.x) - minX) / cellX));
    const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z, c.z) - minZ) / cellZ));
    const j1 = Math.min(resolution - 1, Math.ceil((Math.max(a.z, b.z, c.z) - minZ) / cellZ));
    const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (det === 0) return;

    for (let j = j0; j <= j1; j++) {
      const pz = minZ + j * cellZ;
      for (let i = i0; i <= i1; i++) {
        const px = minX + i * cellX;
        const wa = ((b.z - c.z) * (px - c.x) + (c.x - b.x) * (pz - c.z)) / det;
        const wb = ((c.z - a.z) * (px - c.x) + (a.x - c.x) * (pz - c.z)) / det;
        const wc = 1 - wa - wb;
        const epsilon = -1e-4;
        if (wa < epsilon || wb < epsilon || wc < epsilon) continue;
        const h = wa * a.y + wb * b.y + wc * c.y;
        const k = j * resolution + i;
        if (h > heights[k]) heights[k] = h;
      }
    }
  }

  for (let k = 0; k < heights.length; k++) if (heights[k] === -Infinity) heights[k] = 0;
  return createGridHeightField(heights, resolution, { minX, maxX, minZ, maxZ });
}

/** A height field over a regular grid of `resolution` x `resolution` heights (row-major, z rows). */
export function createGridHeightField(heights: Float32Array, resolution: number, bounds: HeightBounds): HeightField {
  const { minX, maxX, minZ, maxZ } = bounds;
  const cellX = (maxX - minX) / (resolution - 1);
  const cellZ = (maxZ - minZ) / (resolution - 1);
  const heightAt = (i: number, j: number): number => heights[j * resolution + i];

  return {
    bounds,
    sample(x, z) {
      const gx = (x - minX) / cellX;
      const gz = (z - minZ) / cellZ;
      if (gx < 0 || gz < 0 || gx > resolution - 1 || gz > resolution - 1) return null;
      const i = Math.min(Math.floor(gx), resolution - 2);
      const j = Math.min(Math.floor(gz), resolution - 2);
      const fx = gx - i;
      const fz = gz - j;
      const top = heightAt(i, j) * (1 - fx) + heightAt(i + 1, j) * fx;
      const bottom = heightAt(i, j + 1) * (1 - fx) + heightAt(i + 1, j + 1) * fx;
      return top * (1 - fz) + bottom * fz;
    },
  };
}
