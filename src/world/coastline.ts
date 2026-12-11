import type { BufferGeometry } from 'three';

/** Model-space half-width of the terrain tile. */
const TILE_HALF = 3.4;
/** Model-space height the edges are pulled down to: a little below sea level. */
const SEABED_HEIGHT = -1.04;
/** Where the falloff starts and ends, as a fraction of the way from the centre to the edge. */
const FALLOFF_START = 0.72;
const FALLOFF_END = 0.95;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * The terrain is a square tile whose flat edges sit above the sea. This pulls the outer band down
 * below sea level along a wobbly, rounded outline, so it reads as an island with a natural coast.
 * Works in the model's own space (x/y across, z up). Returns a new geometry.
 */
export function shapeCoastline(source: BufferGeometry): BufferGeometry {
  const geometry = source.clone();
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i) / TILE_HALF;
    const y = positions.getY(i) / TILE_HALF;
    // A rounded square (superellipse) so the coast isn't a circle or a square.
    const radius = Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(y), 4), 0.25);
    const angle = Math.atan2(y, x);
    const wobble = 0.05 * Math.sin(angle * 3 + 1.3) + 0.03 * Math.sin(angle * 7 + 0.4) + 0.015 * Math.sin(angle * 13);
    const t = smoothstep(FALLOFF_START + wobble, FALLOFF_END + wobble, radius);
    const z = positions.getZ(i);
    positions.setZ(i, z + (Math.min(z, SEABED_HEIGHT) - z) * t);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
