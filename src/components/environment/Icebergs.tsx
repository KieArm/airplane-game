import { useGLTF } from '@react-three/drei';
import type { Mesh } from 'three';
import type { GLTF } from 'three-stdlib';
import { SEA_LEVEL } from '../../world/worldConfig';
import { icebergs } from '../../world/icebergs';

type IcebergGLTF = GLTF & { nodes: Record<'Iceberg_0' | 'Iceberg_1' | 'Iceberg_2', Mesh> };

const MODEL_URL = './models/props/icebergs.glb';
const SHAPE_NODES = ['Iceberg_0', 'Iceberg_1', 'Iceberg_2'] as const;

export default function Icebergs() {
  const { nodes } = useGLTF(MODEL_URL, false) as unknown as IcebergGLTF;
  return (
    <>
      {icebergs.map((berg, i) => {
        const node = nodes[SHAPE_NODES[berg.shape]];
        return (
          <mesh
            // A fixed list that never reorders: the index is its identity.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={i}
            geometry={node.geometry}
            material={node.material}
            position={[berg.x, SEA_LEVEL, berg.z]}
            rotation={[0, berg.rotation, 0]}
            scale={berg.scale}
            castShadow
            receiveShadow
          />
        );
      })}
    </>
  );
}

// Not Draco-compressed: false keeps drei from pointing its shared decoder at its CDN default.
useGLTF.preload(MODEL_URL, false);
