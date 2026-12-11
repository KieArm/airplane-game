import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, DataTexture, MeshStandardMaterial } from 'three';
import { buildHeightField } from '../world/heightField';
import { shapeCoastline } from '../world/coastline';
import type { DetailedTerrain } from '../world/terrainMesh';
import { buildDetailedTerrain } from '../world/terrainMesh';
import type { TerrainBake } from '../world/terrainBake';
import { bakeTerrainLighting } from '../world/terrainBake';
import { SUN_DIRECTION } from '../world/sun';
import { TERRAIN_OFFSET_Y, TERRAIN_SCALE } from '../world/worldConfig';
import { createTerrainMaterial } from './environment/terrainMaterial';
import { createNoiseTexture } from './environment/noiseTexture';

/** Resolution of the heightmap sampled from the original model (the detailed grid is built from it). */
const SOURCE_RESOLUTION = 512;
/** Size and bump strength of the tiling noise texture shared by the terrain and the sea. */
const NOISE_SIZE = 512;
const NOISE_STRENGTH = 3.5;
/** Three clamps this to what the GPU supports. */
const NOISE_ANISOTROPY = 16;
const MODEL_TRANSFORM = new Matrix4().compose(
  new Vector3(0, TERRAIN_OFFSET_Y, 0),
  new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0)),
  new Vector3(TERRAIN_SCALE, TERRAIN_SCALE, TERRAIN_SCALE)
);

export interface IslandAssets {
  terrain: DetailedTerrain;
  bake: TerrainBake;
  /** Tiling noise (normals in RGB, height in A), shared by the terrain and the sea. */
  noiseMap: DataTexture;
  material: MeshStandardMaterial;
}

const built = new WeakMap<BufferGeometry, IslandAssets>();

/**
 * Builds the island from the loaded model once and keeps it for the page's lifetime. Not in
 * useMemo: while other models are still loading, React throws away the component's memoised
 * values and renders it again, which rebuilt the island (most of a second) a second time.
 */
export function getIslandAssets(source: BufferGeometry): IslandAssets {
  const cached = built.get(source);
  if (cached) return cached;

  const shaped = shapeCoastline(source);
  const sourceField = buildHeightField(shaped, MODEL_TRANSFORM, SOURCE_RESOLUTION);
  shaped.dispose();
  const terrain = buildDetailedTerrain(sourceField);
  const bake = bakeTerrainLighting(terrain.field, SUN_DIRECTION);
  const noiseMap = createNoiseTexture(NOISE_SIZE, NOISE_STRENGTH);
  noiseMap.anisotropy = NOISE_ANISOTROPY;
  const material = createTerrainMaterial(bake, noiseMap);

  const assets: IslandAssets = { terrain, bake, noiseMap, material };
  built.set(source, assets);
  return assets;
}
