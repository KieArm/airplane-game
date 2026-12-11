/**
 * Terrain height sampled on a regular grid, built once when the island is made. Sampling is O(1),
 * so collision, camera and spawning can query it every frame.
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
