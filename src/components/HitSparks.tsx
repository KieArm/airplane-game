import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { MAX_SPARKS, sparks } from '../game/sparks';
import { createStreakGeometry, createStreakMaterial, markStreaksUpdated, setStreak } from './effects/streaks';

/** Seconds of motion each spark's streak covers (longer = more motion-blurred). */
const STREAK_TIME = 0.04;
const tail = new Vector3();

/** Sparks spraying off whatever the bullets hit. */
export default function HitSparks() {
  const buffers = useMemo(() => createStreakGeometry(MAX_SPARKS), []);
  const material = useMemo(() => createStreakMaterial('#ffffff', '#ffc25a', 3), []);
  useEffect(
    () => () => {
      buffers.geometry.dispose();
      material.dispose();
    },
    [buffers, material]
  );

  useFrame(() => {
    for (let i = 0; i < MAX_SPARKS; i++) {
      const spark = sparks[i];
      if (spark.life <= 0) {
        setStreak(buffers, i, spark.position, spark.position, 0, 0);
        continue;
      }
      tail.copy(spark.position).addScaledVector(spark.velocity, -STREAK_TIME);
      setStreak(buffers, i, tail, spark.position, 0.25, Math.min(1, spark.life * 4));
    }
    markStreaksUpdated(buffers);
  });

  return <mesh geometry={buffers.geometry} material={material} frustumCulled={false} renderOrder={5} />;
}
