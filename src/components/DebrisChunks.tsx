import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { InstancedMesh } from 'three';
import { MAX_DEBRIS, debris } from '../game/debris';

const matrix = new Matrix4();
const rotation = new Quaternion();
const euler = new Euler();
const scale = new Vector3();
const hidden = new Matrix4().makeScale(0, 0, 0);

/** Debris chunks from destroyed targets and crashes, as one instanced mesh. */
export default function DebrisChunks() {
  const mesh = useRef<InstancedMesh>(null);

  useFrame(() => {
    const current = mesh.current;
    if (!current) return;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const chunk = debris[i];
      if (chunk.life <= 0) {
        current.setMatrixAt(i, hidden);
        continue;
      }
      // Shrink away over the last half-second of life.
      scale.setScalar(chunk.size * Math.min(1, chunk.life * 2));
      rotation.setFromEuler(euler.set(chunk.rotation.x, chunk.rotation.y, chunk.rotation.z));
      matrix.compose(chunk.position, rotation, scale);
      current.setMatrixAt(i, matrix);
      current.setColorAt(i, chunk.color);
    }
    current.instanceMatrix.needsUpdate = true;
    if (current.instanceColor) current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_DEBRIS]} frustumCulled={false} castShadow>
      <tetrahedronGeometry args={[1]} />
      {/* Created up front so the material compiles with per-instance colours. */}
      <instancedBufferAttribute attach="instanceColor" args={[new Float32Array(MAX_DEBRIS * 3), 3]} />
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
}
