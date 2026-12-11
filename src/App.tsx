import { PerspectiveCamera, Environment } from '@react-three/drei';
import { EffectComposer } from '@react-three/postprocessing';
import SphereEnv from './components/SphereEnv';
import IcyTerrain from './components/IcyTerrain';
import Airplane from './components/Airplane';
import Targets from './components/Targets';
import GameAudio from './components/GameAudio';

import { MotionBlur } from './components/MotionBlur';

export default function App() {
  return (
    <>
      <SphereEnv />
      <Environment background={false} files={'./textures/puresky2k.hdr'} />
      <PerspectiveCamera makeDefault near={0.5} far={20000} />

      <IcyTerrain />
      <Airplane />
      <Targets />
      <GameAudio />

      <EffectComposer>
        <MotionBlur />
      </EffectComposer>
    </>
  );
}
