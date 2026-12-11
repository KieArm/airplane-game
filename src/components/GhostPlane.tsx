import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import type { BufferGeometry, Group, Mesh } from 'three';
import type { GLTF } from 'three-stdlib';
import { ghostPose } from '../game/ghost';
import type { GhostPose } from '../game/ghost';
import useGameStore from '../store/store';
import { PLANE_MODEL_SCALE } from '../world/worldConfig';

const MODEL_URL = './models/p-51/scene.glb';
const DRACO_DECODER_PATH = './draco/';
/** The model's body parts (the propeller is left off: a spinning ghost prop is just noise). */
const PARTS = ['WINGS_Wings_0', 'FUZELAGE_Fuzelage_0', 'PROPELER_Cone_0', 'EXHAUST_EXHAUST_0', 'CANNON_CANNON_0'] as const;

type PlaneGLTF = GLTF & { nodes: Record<(typeof PARTS)[number], Mesh> };

const pose: GhostPose = { position: new Vector3(), forward: new Vector3(), up: new Vector3() };
const left = new Vector3();
const ghostMatrix = new Matrix4();

// A see-through copy of the plane flying your best run on this course, so you can race it.
export default function GhostPlane() {
  const inRun = useGameStore((s) => s.phase === 'playing' || s.phase === 'paused');
  const enabled = useGameStore((s) => s.settings.ghost);
  const group = useRef<Group>(null);
  const { nodes } = useGLTF(MODEL_URL, DRACO_DECODER_PATH) as unknown as PlaneGLTF;
  const material = useMemo(
    () => new MeshBasicMaterial({ color: '#5cc8ff', transparent: true, opacity: 0.5, depthWrite: false }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);
  const geometries: BufferGeometry[] = PARTS.map((part) => nodes[part].geometry);

  useFrame(() => {
    const current = group.current;
    if (!current) return;
    current.visible = inRun && enabled && ghostPose(pose);
    if (!current.visible) return;
    left.crossVectors(pose.up, pose.forward).normalize();
    current.matrix.copy(ghostMatrix.makeBasis(left, pose.up, pose.forward).setPosition(pose.position));
    current.matrixWorldNeedsUpdate = true;
  });

  return (
    <group ref={group} matrixAutoUpdate={false} visible={false}>
      <group scale={PLANE_MODEL_SCALE}>
        {geometries.map((geometry, i) => (
          <mesh key={PARTS[i]} geometry={geometry} material={material} rotation={[-Math.PI / 2, 0, 0]} scale={100} />
        ))}
      </group>
    </group>
  );
}
