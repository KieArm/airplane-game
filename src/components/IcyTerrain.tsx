import { useEffect, useMemo } from 'react';
import { setTerrainHeightField } from '../world/ground';
import { setTreeObstacles } from '../world/treeObstacles';
import { visibleTrees } from '../world/forest';
import { getIslandAssets } from './islandAssets';
import useGameStore from '../store/store';
import Sea from './environment/Sea';
import DistantIslands from './environment/DistantIslands';
import Forest from './environment/Forest';

// The island: its shape is made in code (islandShape), built into a dense detailed mesh in world
// space and shaded procedurally with baked mountain shadows.
export default function IcyTerrain() {
  const { terrain, trees: allTrees, noiseMap, material } = getIslandAssets();
  // Low quality draws a lighter mesh; collision still uses the full grid (they differ by a metre or two).
  // It also draws fewer trees, and only those are solid.
  const quality = useGameStore((s) => s.settings.quality);
  const lowQuality = quality === 'low';
  const trees = useMemo(() => visibleTrees(allTrees, quality), [allTrees, quality]);

  useEffect(() => {
    setTerrainHeightField(terrain.field);
    setTreeObstacles(trees);
    return () => {
      setTerrainHeightField(null);
      setTreeObstacles(null);
    };
  }, [terrain, trees]);

  // The sea is drawn here because its shallows and foam come from the terrain's heightmap.
  return (
    <>
      <mesh geometry={lowQuality ? terrain.mediumDetailGeometry : terrain.geometry} material={material} receiveShadow />
      <Forest trees={trees} />
      <Sea heightField={terrain.field} noiseMap={noiseMap} />
      <DistantIslands geometry={terrain.lowDetailGeometry} material={material} />
    </>
  );
}
