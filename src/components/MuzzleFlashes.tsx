import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { plane } from '../flight/planeState';
import { MUZZLES } from '../game/bullets';
import { MUZZLE_FLASH_TIME, muzzleFlash } from '../game/sparks';
import { createStreakGeometry, createStreakMaterial, markStreaksUpdated, setStreak } from './effects/streaks';

const FLASH_LENGTH = 3.5;
const FLASH_WIDTH = 2.2;
const base = new Vector3();
const tip = new Vector3();

/** A short, bright flash at each wing gun as it fires. */
export default function MuzzleFlashes() {
  const buffers = useMemo(() => createStreakGeometry(MUZZLES.length), []);
  const material = useMemo(() => createStreakMaterial('#ffffff', '#ffb347', 4), []);
  useEffect(
    () => () => {
      buffers.geometry.dispose();
      material.dispose();
    },
    [buffers, material]
  );

  useFrame(() => {
    MUZZLES.forEach((muzzle, i) => {
      const strength = muzzleFlash[i] / MUZZLE_FLASH_TIME;
      base
        .copy(plane.position)
        .addScaledVector(plane.left, muzzle.x)
        .addScaledVector(plane.up, muzzle.y)
        .addScaledVector(plane.forward, muzzle.z);
      // Drawn tip-first so the bright end sits at the gun and fades forward.
      tip.copy(base).addScaledVector(plane.forward, FLASH_LENGTH * (0.7 + Math.random() * 0.6));
      setStreak(buffers, i, tip, base, strength > 0 ? FLASH_WIDTH * (0.8 + Math.random() * 0.4) : 0, strength);
    });
    markStreaksUpdated(buffers);
  });

  return <mesh geometry={buffers.geometry} material={material} frustumCulled={false} renderOrder={5} />;
}
