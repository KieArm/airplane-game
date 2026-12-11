import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { Material, Mesh } from 'three';
import type { GLTF } from 'three-stdlib';
import { buildHeightField } from '../world/heightField';
import { setTerrainHeightField } from '../world/ground';
import { TERRAIN_OFFSET_Y, TERRAIN_SCALE } from '../world/worldConfig';

type TerrainGLTF = GLTF & {
  nodes: { Object_2: Mesh };
  materials: { Material: Material };
};

const HEIGHT_FIELD_RESOLUTION = 512;
const POSITION: [number, number, number] = [0, TERRAIN_OFFSET_Y, 0];
const ROTATION: [number, number, number] = [-Math.PI / 2, 0, 0];

export default function IcyTerrain() {
  const { nodes, materials } = useGLTF('./models/terrain/icy4k.glb') as TerrainGLTF;
  const geometry = nodes.Object_2.geometry;

  const heightField = useMemo(() => {
    const transform = new Matrix4().compose(
      new Vector3(...POSITION),
      new Quaternion().setFromEuler(new Euler(...ROTATION)),
      new Vector3(TERRAIN_SCALE, TERRAIN_SCALE, TERRAIN_SCALE)
    );
    return buildHeightField(geometry, transform, HEIGHT_FIELD_RESOLUTION);
  }, [geometry]);

  useEffect(() => {
    setTerrainHeightField(heightField);
    return () => setTerrainHeightField(null);
  }, [heightField]);

  return (
    <mesh
      geometry={geometry}
      material={materials.Material}
      position={POSITION}
      rotation={ROTATION}
      scale={TERRAIN_SCALE}
      receiveShadow
    />
  );
}

useGLTF.preload('./models/terrain/icy4k.glb');
