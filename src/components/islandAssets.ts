import type { DataTexture, MeshStandardMaterial } from 'three';
import { createIslandShape } from '../world/islandShape';
import type { TreePlacement } from '../world/forest';
import { placeTrees } from '../world/forest';
import type { DetailedTerrain } from '../world/terrainMesh';
import { buildDetailedTerrain } from '../world/terrainMesh';
import type { TerrainBake } from '../world/terrainBake';
import { bakeTerrainLighting } from '../world/terrainBake';
import { SUN_DIRECTION } from '../world/sun';
import { createTerrainMaterial } from './environment/terrainMaterial';
import { createNoiseTexture } from './environment/noiseTexture';

/** Size and bump strength of the tiling noise texture shared by the terrain and the sea. */
const NOISE_SIZE = 512;
const NOISE_STRENGTH = 3.5;
/** Three clamps this to what the GPU supports. */
const NOISE_ANISOTROPY = 16;

export interface IslandAssets {
  terrain: DetailedTerrain;
  bake: TerrainBake;
  trees: TreePlacement[];
  /** Tiling noise (normals in RGB, height in A), shared by the terrain and the sea. */
  noiseMap: DataTexture;
  material: MeshStandardMaterial;
}

let built: IslandAssets | null = null;

/**
 * Builds the island once and keeps it for the page's lifetime. Not in useMemo: while models are
 * still loading, React throws away the component's memoised values and renders it again, which
 * would rebuild the island (most of a second) a second time.
 */
export function getIslandAssets(): IslandAssets {
  if (built) return built;
  const terrain = buildDetailedTerrain(createIslandShape());
  const bake = bakeTerrainLighting(terrain.field, SUN_DIRECTION);
  const trees = placeTrees(terrain.field);
  const noiseMap = createNoiseTexture(NOISE_SIZE, NOISE_STRENGTH);
  noiseMap.anisotropy = NOISE_ANISOTROPY;
  const material = createTerrainMaterial(bake, noiseMap);
  built = { terrain, bake, trees, noiseMap, material };
  return built;
}
