import { useGLTF } from '@react-three/drei';
import type { Material, Mesh } from 'three';
import type { GLTF } from 'three-stdlib';

type TerrainGLTF = GLTF & {
  nodes: { Object_2: Mesh };
  materials: { Material: Material };
};

export default function IcyTerrain() {
  const { nodes, materials } = useGLTF('./models/terrain/icy4k.glb') as TerrainGLTF;
  return (
    <group dispose={null} scale={1.2}>
      <mesh geometry={nodes.Object_2.geometry} material={materials.Material} rotation={[-Math.PI / 2, 0, 0]} />
    </group>
  );
}

useGLTF.preload('./models/terrain/icy4k.glb');
