import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { TorusGeometry } from 'three';
import type { Mesh } from 'three';
import { RING_RADIUS, RING_TUBE, ring } from '../game/rings';
import useGameStore from '../store/store';

/** The active ring: glowing gold, with a slow pulse so it catches the eye at distance. */
export default function RingView() {
  const playing = useGameStore((s) => s.phase === 'playing');
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(() => new TorusGeometry(RING_RADIUS, RING_TUBE, 12, 64), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    mesh.current.position.copy(ring.centre);
    mesh.current.quaternion.copy(ring.rotation);
    mesh.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * 0.04);
  });

  return (
    <mesh ref={mesh} geometry={geometry} visible={playing}>
      <meshStandardMaterial color='#ffc94a' emissive='#ffb020' emissiveIntensity={2.5} toneMapped={false} />
    </mesh>
  );
}
