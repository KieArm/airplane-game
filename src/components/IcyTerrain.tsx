import { useEffect } from 'react';
import { setTerrainHeightField } from '../world/ground';
import { getIslandAssets } from './islandAssets';
import useGameStore from '../store/store';
import Sea from './environment/Sea';
import DistantIslands from './environment/DistantIslands';
import Forest from './environment/Forest';

// The island: its shape is made in code (islandShape), built into a dense detailed mesh in world
// space and shaded procedurally with baked mountain shadows.
export default function IcyTerrain() {
  const { terrain, noiseMap, material } = getIslandAssets();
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
      <Forest heightField={terrain.field} />
      <Sea heightField={terrain.field} noiseMap={noiseMap} />
      <DistantIslands geometry={terrain.lowDetailGeometry} material={material} />
    </>
  );
}
