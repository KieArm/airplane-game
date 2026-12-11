import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { Group } from 'three';
import { plane } from '../flight/planeState';
import { ring } from '../game/rings';
import useGameStore from '../store/store';

/** Where the arrow floats: in front of and above the plane, in the plane's frame. */
const AHEAD = 22;
const ABOVE = 5;
const position = new Vector3();

/** A small arrow over the nose that always points at the active ring. */
export default function GuideArrow() {
  const playing = useGameStore((s) => s.phase === 'playing');
  const group = useRef<Group>(null);

  useFrame(() => {
    if (!group.current) return;
    position.copy(plane.position).addScaledVector(plane.forward, AHEAD).addScaledVector(plane.up, ABOVE);
    group.current.position.copy(position);
    group.current.lookAt(ring.centre);
  });

  // The cone points along +Z after rotation, so lookAt aims its tip at the ring.
  return (
    <group ref={group} visible={playing}>
      <mesh rotation={[Math.PI / 2, 0, 0]} renderOrder={10}>
        <coneGeometry args={[0.9, 3, 12]} />
        <meshBasicMaterial color='#ffd65a' transparent opacity={0.85} depthTest={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
