import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { HAZE_COLOR } from '../../world/sun';
import { createSkyMaterial } from './skyMaterial';

const FOG_START = 1200;
const FOG_END = 11000;

/** The sky dome. Its position doesn't matter: the shader centres it on the camera. */
function SkyDome({ animate }: { animate: boolean }) {
  const sky = useMemo(() => createSkyMaterial(), []);
  useEffect(() => () => sky.material.dispose(), [sky]);
  useFrame((_, delta) => {
    if (animate) sky.time.value += delta;
  });
  return (
    <mesh material={sky.material} frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[1, 48, 24]} />
    </mesh>
  );
}

// The sky, rendered once more into the environment map so reflections and ambient light on the
// plane, terrain and sea match it, plus distance haze in the horizon's colour.
export default function WorldSky() {
  return (
    <>
      <SkyDome animate />
      <Environment frames={1} resolution={256}>
        <SkyDome animate={false} />
      </Environment>
      <fog attach='fog' args={[HAZE_COLOR, FOG_START, FOG_END]} />
    </>
  );
}
