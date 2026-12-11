import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { Mesh } from 'three';
import type { GLTF } from 'three-stdlib';
import { buildHeightField } from '../world/heightField';
import { setTerrainHeightField } from '../world/ground';
import { shapeCoastline } from '../world/coastline';
import { bakeTerrainLighting } from '../world/terrainBake';
import { SUN_DIRECTION } from '../world/sun';
import { TERRAIN_OFFSET_Y, TERRAIN_SCALE } from '../world/worldConfig';
import { createTerrainMaterial } from './environment/terrainMaterial';
import Sea from './environment/Sea';
import DistantIslands from './environment/DistantIslands';

type TerrainGLTF = GLTF & {
  nodes: { Object_2: Mesh };
};

const HEIGHT_FIELD_RESOLUTION = 512;
const POSITION: [number, number, number] = [0, TERRAIN_OFFSET_Y, 0];
const ROTATION: [number, number, number] = [-Math.PI / 2, 0, 0];

export default function IcyTerrain() {
  const { nodes } = useGLTF('./models/terrain/icy4k.glb') as TerrainGLTF;

  // Reshape the coast and build the heightmap from the result; lighting is then baked from the heightmap.
  const { geometry, heightField } = useMemo(() => {
    const shaped = shapeCoastline(nodes.Object_2.geometry);
    const transform = new Matrix4().compose(
      new Vector3(...POSITION),
      new Quaternion().setFromEuler(new Euler(...ROTATION)),
      new Vector3(TERRAIN_SCALE, TERRAIN_SCALE, TERRAIN_SCALE)
    );
    const field = buildHeightField(shaped, transform, HEIGHT_FIELD_RESOLUTION);
    return { geometry: shaped, heightField: field };
  }, [nodes]);

  const bake = useMemo(() => bakeTerrainLighting(heightField, SUN_DIRECTION), [heightField]);
  const material = useMemo(() => createTerrainMaterial(bake), [bake]);

  useEffect(() => {
    setTerrainHeightField(heightField);
    return () => setTerrainHeightField(null);
  }, [heightField]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      bake.texture.dispose();
    },
    [geometry, material, bake]
  );

  // The sea is drawn here because its shallows and foam come from the terrain's heightmap.
  return (
    <>
      <mesh geometry={geometry} material={material} position={POSITION} rotation={ROTATION} scale={TERRAIN_SCALE} receiveShadow />
      <Sea heightField={heightField} />
      <DistantIslands geometry={geometry} material={material} />
    </>
  );
}

useGLTF.preload('./models/terrain/icy4k.glb');
