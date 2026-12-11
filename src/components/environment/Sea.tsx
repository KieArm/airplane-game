import { useEffect, useMemo, useRef } from 'react';
import type { Mesh } from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import type { HeightField } from '../../world/heightField';
import { bakeSeaDepth } from '../../world/seaDepth';
import { SEA_LEVEL } from '../../world/worldConfig';
import { createSeaMaterial } from './seaMaterial';
import { createWaterNormalMap } from './waterNormalMap';

/** Wide enough to reach the haze in every direction; it follows the camera, so its edge never shows. */
const SEA_SIZE = 36000;

export default function Sea({ heightField }: { heightField: HeightField }) {
  const gl = useThree((s) => s.gl);
  const depth = useMemo(() => bakeSeaDepth(heightField), [heightField]);
  const waveMap = useMemo(() => {
    const texture = createWaterNormalMap(512, 3.5);
    texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    return texture;
  }, [gl]);
  const sea = useMemo(() => createSeaMaterial(depth, waveMap), [depth, waveMap]);
  const mesh = useRef<Mesh>(null);

  useEffect(
    () => () => {
      depth.texture.dispose();
      waveMap.dispose();
      sea.material.dispose();
    },
    [depth, waveMap, sea]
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
