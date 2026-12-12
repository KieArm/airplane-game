import { use } from 'react';
import type { DataTexture, MeshStandardMaterial } from 'three';
import type { TreePlacement } from '../world/forest';
import { placeTrees } from '../world/forest';
import type { DetailedTerrain } from '../world/terrainMesh';
import { terrainFromHeights } from '../world/terrainMesh';
import type { TerrainBake } from '../world/terrainBake';
import { terrainLightingTexture } from '../world/terrainBake';
import type { IslandBuildRequest, IslandBuildResult } from '../world/islandBuild.worker';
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

/** Runs the island's heavy number crunching in a worker, so the page stays responsive meanwhile. */
function buildInWorker(): Promise<IslandBuildResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../world/islandBuild.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<IslandBuildResult>) => {
      worker.terminate();
      resolve(event.data);
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(`Island build failed: ${event.message}`));
    };
    const request: IslandBuildRequest = { sun: { x: SUN_DIRECTION.x, y: SUN_DIRECTION.y, z: SUN_DIRECTION.z } };
    worker.postMessage(request);
  });
}

function assemble({ heights, lighting, bounds }: IslandBuildResult): IslandAssets {
  const terrain = terrainFromHeights(heights, bounds);
  const bake = terrainLightingTexture(lighting, bounds);
  const trees = placeTrees(terrain.field);
  const noiseMap = createNoiseTexture(NOISE_SIZE, NOISE_STRENGTH);
  noiseMap.anisotropy = NOISE_ANISOTROPY;
  const material = createTerrainMaterial(bake, noiseMap);
  return { terrain, bake, trees, noiseMap, material };
}

let island: Promise<IslandAssets> | null = null;

/**
 * Starts building the island, once for the page's lifetime. Call it as early as possible (main.tsx
 * does, before the first render), so the worker runs while the scripts, models and sounds load.
 */
export function startIslandBuild(): Promise<IslandAssets> {
  island ??= buildInWorker().then(assemble);
  return island;
}

/** The island's assets; suspends (inside the scene's Suspense) until they're built. */
export function useIslandAssets(): IslandAssets {
  return use(startIslandBuild());
}
