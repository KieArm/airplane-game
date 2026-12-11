import { useEffect, useMemo, useRef } from 'react';
import type { Mesh, Texture } from 'three';
import { useFrame } from '@react-three/fiber';
import type { HeightField } from '../../world/heightField';
import { bakeSeaDepth } from '../../world/seaDepth';
import { SEA_LEVEL } from '../../world/worldConfig';
import { createSeaMaterial } from './seaMaterial';

/** Wide enough to reach the haze in every direction; it follows the camera, so its edge never shows. */
const SEA_SIZE = 36000;

interface SeaProps {
  heightField: HeightField;
  /** Shared noise texture (normals in RGB); its owner disposes it. */
  noiseMap: Texture;
}

export default function Sea({ heightField, noiseMap }: SeaProps) {
  const depth = useMemo(() => bakeSeaDepth(heightField), [heightField]);
  const sea = useMemo(() => createSeaMaterial(depth, noiseMap), [depth, noiseMap]);
  const mesh = useRef<Mesh>(null);

  useEffect(
    () => () => {
      depth.texture.dispose();
      sea.material.dispose();
    },
    [depth, sea]
  );

  useFrame(({ camera }, delta) => {
    sea.time.value += delta;
    if (!mesh.current) return;
    // Waves and colour are computed in world space, so moving the plane under the camera doesn't
    // shift them. The chase camera sets its matrix directly, so read its position from there.
    mesh.current.position.x = camera.matrix.elements[12];
    mesh.current.position.z = camera.matrix.elements[14];
  });

  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, SEA_LEVEL, 0]} material={sea.material}>
      <planeGeometry args={[SEA_SIZE, SEA_SIZE]} />
    </mesh>
  );
}
