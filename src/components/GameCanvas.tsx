import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import App from '../App';
import useGameStore from '../store/store';
import type { Quality } from '../store/settings';

/**
 * Pixel ratio per quality. High is capped below 2x: on high-DPI screens the extra pixels cost far
 * more than they show. Low draws at CSS resolution, which phones need to keep up.
 */
const PIXEL_RATIO: Record<Quality, number | [number, number]> = {
  high: [1, 1.5],
  low: 1,
};

/** The 3D view. Its resolution follows the graphics quality setting. */
export function GameCanvas() {
  const quality = useGameStore((s) => s.settings.quality);
  return (
    // 'percentage' = PCFShadowMap: three.js removed the soft variant R3F asks for by default.
    <Canvas shadows='percentage' dpr={PIXEL_RATIO[quality]}>
      <Suspense fallback={null}>
        <App />
      </Suspense>
    </Canvas>
  );
}
