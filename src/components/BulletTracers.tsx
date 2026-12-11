import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { InstancedMesh } from 'three';
import { MAX_BULLETS, bullets } from '../game/bullets';

const TRACER_LENGTH = 9;
const Z_AXIS = new Vector3(0, 0, 1);
const matrix = new Matrix4();
const rotation = new Quaternion();
const direction = new Vector3();
const scale = new Vector3(1, 1, 1);
const hidden = new Matrix4().makeScale(0, 0, 0);

/** Bright streaks for each live bullet, drawn as one instanced mesh. */
export default function BulletTracers() {
  const mesh = useRef<InstancedMesh>(null);

  useFrame(() => {
    const current = mesh.current;
    if (!current) return;
    for (let i = 0; i < MAX_BULLETS; i++) {
      const bullet = bullets[i];
      if (!bullet.active) {
        current.setMatrixAt(i, hidden);
        continue;
      }
      direction.copy(bullet.velocity).normalize();
      rotation.setFromUnitVectors(Z_AXIS, direction);
      matrix.compose(bullet.position, rotation, scale);
      current.setMatrixAt(i, matrix);
    }
    current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_BULLETS]} frustumCulled={false}>
      <boxGeometry args={[0.25, 0.25, TRACER_LENGTH]} />
      <meshBasicMaterial color='#ffb347' toneMapped={false} />
    </instancedMesh>
  );
}
