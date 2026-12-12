// The island's heavy number crunching, off the main thread: the terrain heights (noise on a
// 512 x 512 grid) and the baked mountain shadows (a march towards the sun per texel). On a phone
// this was several seconds of a frozen page. Receives the sun's direction, answers with both
// arrays (transferred, not copied); islandAssets.ts builds the meshes and textures from them.

import { createIslandShape } from './islandShape';
import { computeTerrainHeights, TERRAIN_RESOLUTION } from './terrainHeights';
import { createGridHeightField } from './heightField';
import type { Direction } from './terrainBake';
import { bakeTerrainLightingData } from './terrainBake';
import type { HeightBounds } from './heightField';

export interface IslandBuildRequest {
  sun: Direction;
}

export interface IslandBuildResult {
  heights: Float32Array<ArrayBuffer>;
  lighting: Uint8Array<ArrayBuffer>;
  bounds: HeightBounds;
}

self.onmessage = (event: MessageEvent<IslandBuildRequest>) => {
  const shape = createIslandShape();
  const heights = computeTerrainHeights(shape);
  const field = createGridHeightField(heights, TERRAIN_RESOLUTION, shape.bounds);
  const lighting = bakeTerrainLightingData(field, event.data.sun);
  const result: IslandBuildResult = { heights, lighting, bounds: shape.bounds };
  self.postMessage(result, { transfer: [heights.buffer, lighting.buffer] });
};
