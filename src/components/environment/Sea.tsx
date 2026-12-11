import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import type { HeightField } from '../../world/heightField';
import { bakeSeaDepth } from '../../world/seaDepth';
import { SEA_LEVEL } from '../../world/worldConfig';
import { createSeaMaterial } from './seaMaterial';

/** Big enough that the edge is always lost in the haze. */
const SEA_SIZE = 40000;

export default function Sea({ heightField }: { heightField: HeightField }) {
  const depth = useMemo(() => bakeSeaDepth(heightField), [heightField]);
  const sea = useMemo(() => createSeaMaterial(depth), [depth]);

  useEffect(
    () => () => {
      depth.texture.dispose();
      sea.material.dispose();
    },
    [depth, sea]
  );

  useFrame((_, delta) => {
    sea.time.value += delta;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SEA_LEVEL, 0]} material={sea.material}>
      <planeGeometry args={[SEA_SIZE, SEA_SIZE]} />
    </mesh>
  );
}
