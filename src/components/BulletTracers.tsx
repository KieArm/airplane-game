import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { MAX_BULLETS, bullets } from '../game/bullets';
import { createStreakGeometry, createStreakMaterial, markStreaksUpdated, setStreak } from './effects/streaks';

const TRACER_LENGTH = 22;
const TRACER_WIDTH = 1.2;
const tail = new Vector3();
const direction = new Vector3();

/** Glowing tracer streaks for every live bullet, in one instanced draw. */
export default function BulletTracers() {
  const buffers = useMemo(() => createStreakGeometry(MAX_BULLETS), []);
  const material = useMemo(() => createStreakMaterial('#fff1c4', '#ff6a10', 3.5), []);
  useEffect(
    () => () => {
      buffers.geometry.dispose();
      material.dispose();
    },
    [buffers, material]
  );

  useFrame(() => {
    for (let i = 0; i < MAX_BULLETS; i++) {
      const bullet = bullets[i];
      if (!bullet.active) {
        setStreak(buffers, i, bullet.position, bullet.position, 0, 0);
        continue;
      }
      direction.copy(bullet.velocity).normalize();
      tail.copy(bullet.position).addScaledVector(direction, -Math.min(TRACER_LENGTH, bullet.travelled));
      setStreak(buffers, i, tail, bullet.position, TRACER_WIDTH, 1);
    }
    markStreaksUpdated(buffers);
  });

  return <mesh geometry={buffers.geometry} material={material} frustumCulled={false} renderOrder={5} />;
}
