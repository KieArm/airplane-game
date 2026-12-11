import { PerspectiveCamera } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import WorldSky from './components/environment/WorldSky';
import SunLight from './components/environment/SunLight';
import Sea from './components/environment/Sea';
import IcyTerrain from './components/IcyTerrain';
import Airplane from './components/Airplane';
import Targets from './components/Targets';
import GameAudio from './components/GameAudio';
import { MotionBlur } from './components/MotionBlur';

export default function App() {
  return (
    <>
      <WorldSky />
      <SunLight />
      <PerspectiveCamera makeDefault near={2} far={20000} />

      <IcyTerrain />
      <Sea />
      <Airplane />
      <Targets />
      <GameAudio />

      <EffectComposer>
        <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.8} mipmapBlur />
        <MotionBlur />
      </EffectComposer>
    </>
  );
}
