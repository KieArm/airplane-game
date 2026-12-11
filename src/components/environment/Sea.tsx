import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { createWaterNormalTexture } from './waterNormalTexture';
import { SEA_LEVEL } from '../../world/worldConfig';

/** Big enough that the edge is always lost in the haze. */
const SEA_SIZE = 40000;
/** Size of one tile of the wave pattern, metres. */
const WAVE_TILE = 90;
/** Drift of the wave pattern, tiles per second. */
const WAVE_DRIFT = 0.02;

export default function Sea() {
  const gl = useThree((s) => s.gl);
  const normalMap = useMemo(() => {
    const texture = createWaterNormalTexture();
    texture.repeat.set(SEA_SIZE / WAVE_TILE, SEA_SIZE / WAVE_TILE);
    texture.anisotropy = gl.capabilities.getMaxAnisotropy();
    return texture;
  }, [gl]);

  useEffect(() => () => normalMap.dispose(), [normalMap]);

  useFrame((_, delta) => {
    normalMap.offset.x += WAVE_DRIFT * delta;
    normalMap.offset.y += WAVE_DRIFT * 0.6 * delta;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SEA_LEVEL, 0]} receiveShadow>
      <planeGeometry args={[SEA_SIZE, SEA_SIZE]} />
      <meshStandardMaterial color='#163b52' roughness={0.12} metalness={0} normalMap={normalMap} envMapIntensity={1.2} />
    </mesh>
  );
}
