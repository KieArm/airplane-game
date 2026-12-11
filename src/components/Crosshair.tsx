import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { plane } from '../flight/planeState';
import useGameStore from '../store/store';

/** Distance ahead of the plane where the guns' aim is marked, metres. */
const AIM_DISTANCE = 250;
const SIZE = 4;

/** A ring marking where the guns are pointing, always drawn on top. */
export default function Crosshair() {
  const playing = useGameStore((s) => s.phase === 'playing');
  const group = useRef<Group>(null);

  useFrame(({ camera }) => {
    if (!group.current) return;
    group.current.position.copy(plane.position).addScaledVector(plane.forward, AIM_DISTANCE);
    // The chase camera sets its matrix directly, so its quaternion property is stale.
    group.current.quaternion.setFromRotationMatrix(camera.matrix);
  });

  return (
    <group ref={group} visible={playing}>
      <mesh renderOrder={10}>
        <ringGeometry args={[SIZE * 0.8, SIZE, 32]} />
        <meshBasicMaterial color='#ffffff' transparent opacity={0.7} depthTest={false} fog={false} toneMapped={false} />
      </mesh>
      <mesh renderOrder={10}>
        <circleGeometry args={[SIZE * 0.12, 12]} />
        <meshBasicMaterial color='#ffffff' transparent opacity={0.9} depthTest={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
