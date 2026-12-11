import { useEffect } from 'react';
import { useGLTF } from '@react-three/drei';
import type { Mesh } from 'three';
import type { GLTF } from 'three-stdlib';
import { setTerrainHeightField } from '../world/ground';
import { getIslandAssets } from './islandAssets';
import useGameStore from '../store/store';
import Sea from './environment/Sea';
import DistantIslands from './environment/DistantIslands';

type TerrainGLTF = GLTF & {
  nodes: { Object_2: Mesh };
};

// The island: the downloaded terrain model (cut down to positions and indices: its textures went
// unused and its compression needed a decoder fetched at load), reshaped into a natural coastline,
// rebuilt as a dense detailed mesh in world space, shaded procedurally with baked mountain shadows.
export default function IcyTerrain() {
  const { nodes } = useGLTF('./models/terrain/island.glb', false) as unknown as TerrainGLTF;
  const { terrain, noiseMap, material } = getIslandAssets(nodes.Object_2.geometry);
  // Low quality draws a lighter mesh; collision still uses the full grid (they differ by a metre or two).
  const lowQuality = useGameStore((s) => s.settings.quality === 'low');

  useEffect(() => {
    setTerrainHeightField(terrain.field);
    return () => setTerrainHeightField(null);
  }, [terrain]);

  // The sea is drawn here because its shallows and foam come from the terrain's heightmap.
  return (
    <>
      <mesh geometry={lowQuality ? terrain.mediumDetailGeometry : terrain.geometry} material={material} receiveShadow />
      <Sea heightField={terrain.field} noiseMap={noiseMap} />
      <DistantIslands geometry={terrain.lowDetailGeometry} material={material} />
    </>
  );
}

// Not Draco-compressed: false keeps drei from pointing its shared decoder at its CDN default.
useGLTF.preload('./models/terrain/island.glb', false);
