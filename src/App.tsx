import { Suspense } from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import WorldSky from './components/environment/WorldSky';
import SunLight from './components/environment/SunLight';
import CloudLayer from './components/environment/CloudLayer';
import Icebergs from './components/environment/Icebergs';
import IcyTerrain from './components/IcyTerrain';
import GameLoop from './components/GameLoop';
import Airplane from './components/Airplane';
import GhostPlane from './components/GhostPlane';
import TargetModels from './components/TargetModels';
import RingView from './components/RingView';
import RingMarkerTracker from './components/RingMarkerTracker';
import Crosshair from './components/Crosshair';
import BulletTracers from './components/BulletTracers';
import MuzzleFlashes from './components/MuzzleFlashes';
import HitSparks from './components/HitSparks';
import DebrisChunks from './components/DebrisChunks';
import GameAudio from './components/GameAudio';
import { MotionBlur } from './components/MotionBlur';
import ScorePopups from './components/ScorePopups';
import WorldReady from './components/WorldReady';
import useGameStore from './store/store';

export default function App() {
  // Low quality skips post-processing: on a phone, the full-screen passes cost more than the glow is worth.
  const postProcessing = useGameStore((s) => s.settings.quality === 'high');
  return (
    <>
      <WorldSky />
      <SunLight />
      <PerspectiveCamera makeDefault near={2} far={20000} />

      {/* GameLoop first: its frame callback updates the state everything below draws. */}
      <GameLoop />
      <IcyTerrain />
      <CloudLayer />
      <Icebergs />
      <Airplane />
      <GhostPlane />
      <TargetModels />
      <RingView />
      <RingMarkerTracker />
      <Crosshair />
      <BulletTracers />
      <MuzzleFlashes />
      <HitSparks />
      <DebrisChunks />
      <ScorePopups />
      {/* Its own boundary, so the world (and Start) doesn't wait for the music to download. */}
      <Suspense fallback={null}>
        <GameAudio />
      </Suspense>
      <WorldReady postProcessing={postProcessing} />

      {postProcessing && (
        <EffectComposer>
          {/* First: it samples the composer's input (the plain scene), so anything before it would be lost. */}
          <MotionBlur />
          <Bloom luminanceThreshold={1.5} luminanceSmoothing={0.2} intensity={0.8} mipmapBlur />
          {/* Materials skip tone mapping when drawing into the composer's buffer, so it's done here, after the glow. */}
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}
