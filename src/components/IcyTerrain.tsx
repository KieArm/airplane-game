import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { Mesh } from 'three';
import type { GLTF } from 'three-stdlib';
import { buildHeightField } from '../world/heightField';
import { setTerrainHeightField } from '../world/ground';
import { shapeCoastline } from '../world/coastline';
import { buildDetailedTerrain } from '../world/terrainMesh';
import { bakeTerrainLighting } from '../world/terrainBake';
import { SUN_DIRECTION } from '../world/sun';
import { TERRAIN_OFFSET_Y, TERRAIN_SCALE } from '../world/worldConfig';
import { createTerrainMaterial } from './environment/terrainMaterial';
import Sea from './environment/Sea';
import DistantIslands from './environment/DistantIslands';

type TerrainGLTF = GLTF & {
  nodes: { Object_2: Mesh };
};

/** Resolution of the heightmap sampled from the original model (the detailed grid is built from it). */
const SOURCE_RESOLUTION = 512;
const MODEL_TRANSFORM = new Matrix4().compose(
  new Vector3(0, TERRAIN_OFFSET_Y, 0),
  new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0)),
  new Vector3(TERRAIN_SCALE, TERRAIN_SCALE, TERRAIN_SCALE)
);

// The island: the downloaded terrain model, reshaped into a natural coastline, rebuilt as a
// dense detailed mesh in world space, shaded procedurally with baked mountain shadows.
export default function IcyTerrain() {
  const { nodes } = useGLTF('./models/terrain/icy4k.glb') as TerrainGLTF;

  const terrain = useMemo(() => {
    const shaped = shapeCoastline(nodes.Object_2.geometry);
    const sourceField = buildHeightField(shaped, MODEL_TRANSFORM, SOURCE_RESOLUTION);
    shaped.dispose();
    return buildDetailedTerrain(sourceField);
  }, [nodes]);

  const bake = useMemo(() => bakeTerrainLighting(terrain.field, SUN_DIRECTION), [terrain]);
  const material = useMemo(() => createTerrainMaterial(bake), [bake]);

  useEffect(() => {
    setTerrainHeightField(terrain.field);
    return () => setTerrainHeightField(null);
  }, [terrain]);

  useEffect(
    () => () => {
      terrain.geometry.dispose();
      terrain.lowDetailGeometry.dispose();
      material.dispose();
      bake.texture.dispose();
    },
    [terrain, material, bake]
  );

  // The sea is drawn here because its shallows and foam come from the terrain's heightmap.
  return (
    <>
      <mesh geometry={terrain.geometry} material={material} receiveShadow />
      <Sea heightField={terrain.field} />
      <DistantIslands geometry={terrain.lowDetailGeometry} material={material} />
    </>
  );
}

useGLTF.preload('./models/terrain/icy4k.glb');
