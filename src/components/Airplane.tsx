import * as THREE from 'three';
import { useThree, useLoader } from '@react-three/fiber';
import { useRef, useEffect, useState } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Group, Material, Mesh, PerspectiveCamera, PositionalAudio } from 'three';
import type { GLTF } from 'three-stdlib';
import { useFrame } from '@react-three/fiber';
import { updatePlaneAxis } from '../controls/controls';
import useGameStore from '../store/store';

type PlaneGLTF = GLTF & {
  nodes: {
    propeler_BLADES_0: Mesh;
    WINGS_Wings_0: Mesh;
    FUZELAGE_Fuzelage_0: Mesh;
    PROPELER_Cone_0: Mesh;
    EXHAUST_EXHAUST_0: Mesh;
    CANNON_CANNON_0: Mesh;
  };
  materials: {
    BLADES: Material;
    Wings: Material;
    Fuzelage: Material;
    Cone: Material;
    EXHAUST: Material;
    CANNON: Material;
  };
};

const PROPELLER_ACTION = 'propeler|propeler|propeler|propelerAction|propeler|propelerAction';

const x = new Vector3(1, 0, 0);
const y = new Vector3(0, 1, 0);
const z = new Vector3(0, 0, 1);
// eslint-disable-next-line react-refresh/only-export-components
export const planePosition = new Vector3(0, 0, -4.5);

const delayedRotMatrix = new Matrix4();
const delayedQuaternion = new Quaternion();

export default function Airplane() {
  const { targetsRemaining, speed, setSpeed, gameRunning, music, sound } = useGameStore();
  const group = useRef<Group>(null);
  const { nodes, materials, animations } = useGLTF('./models/p-51/scene.glb') as PlaneGLTF;
  const { actions } = useAnimations(animations, group);

  const soundBackground = useRef<PositionalAudio>(null);
  const [listenerBackground] = useState(() => new THREE.AudioListener());
  const bufferBackground = useLoader(THREE.AudioLoader, './sounds/outer-space.mp3');

  const airplaneSound = useRef<PositionalAudio>(null);
  const { camera } = useThree();
  const [listener] = useState(() => new THREE.AudioListener());
  const buffer = useLoader(THREE.AudioLoader, './sounds/propeller.mp3');

  useEffect(() => {
    if (!gameRunning || targetsRemaining < 1) {
      airplaneSound.current?.pause();
      setSpeed(0);
      actions[PROPELLER_ACTION]?.stop();
      x.set(1, 0, 0);
      y.set(0, 1, 0);
      z.set(0, 0, 1);
      planePosition.set(0, 0, -4.5);
    } else {
      camera.add(listener, listenerBackground);
      setSpeed(0.001);
      actions[PROPELLER_ACTION]?.play();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions, targetsRemaining, gameRunning]);

  useEffect(() => {
    const audio = airplaneSound.current;
    if (!audio) return;
    audio.setBuffer(buffer);
    audio.setRefDistance(1);
    audio.setVolume(0.5);
    audio.setLoop(true);
    if (sound && gameRunning) {
      audio.play();
    } else {
      audio.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, gameRunning]);

  useEffect(() => {
    const audio = soundBackground.current;
    if (!audio) return;
    audio.setBuffer(bufferBackground);
    audio.setRefDistance(1);
    audio.setVolume(0.3);
    audio.setLoop(true);
    if (music && gameRunning) {
      audio.play();
    } else {
      audio.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [music, gameRunning]);

  useFrame(({ camera }) => {
    if (!group.current) return;
    updatePlaneAxis(x, y, z, planePosition, camera as PerspectiveCamera, speed);
    const rotMatrix = new Matrix4().makeBasis(x, y, z);
    const matrix = new Matrix4()
      .multiply(new Matrix4().makeTranslation(planePosition.x, planePosition.y, planePosition.z))
      .multiply(rotMatrix);

    group.current.matrixAutoUpdate = false;
    group.current.matrix.copy(matrix);
    group.current.matrixWorldNeedsUpdate = true;

    const quaternionA = new Quaternion().copy(delayedQuaternion);
    const quaternionB = new Quaternion();
    quaternionB.setFromRotationMatrix(rotMatrix);

    const interpolationFactor = 0.05;
    const interpolatedQuaternion = new Quaternion().copy(quaternionA);
    interpolatedQuaternion.slerp(quaternionB, interpolationFactor);
    delayedQuaternion.copy(interpolatedQuaternion);

    delayedRotMatrix.identity();
    delayedRotMatrix.makeRotationFromQuaternion(delayedQuaternion);

    const cameraMatrix = new Matrix4()
      .multiply(new Matrix4().makeTranslation(planePosition.x, planePosition.y, planePosition.z))
      .multiply(delayedRotMatrix)
      .multiply(new Matrix4().makeRotationX(0.2))
      .multiply(new Matrix4().makeRotationY(Math.PI))
      .multiply(new Matrix4().makeTranslation(0, 0.015, 0.3));

    camera.matrixAutoUpdate = false;
    camera.matrix.copy(cameraMatrix);
    camera.matrixWorldNeedsUpdate = true;
  });

  return (
    <group ref={group}>
      <group dispose={null} scale={0.0001}>
        <group name='RootNode'>
          <group name='propeler' position={[0, 0.093, 377.462]} rotation={[-Math.PI / 2, 0, 0]} scale={100}>
            <mesh name='propeler_BLADES_0' geometry={nodes.propeler_BLADES_0.geometry} material={materials.BLADES} />
          </group>
        </group>
        <mesh
          name='WINGS_Wings_0'
          geometry={nodes.WINGS_Wings_0.geometry}
          material={materials.Wings}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
        />
        <mesh
          name='FUZELAGE_Fuzelage_0'
          geometry={nodes.FUZELAGE_Fuzelage_0.geometry}
          material={materials.Fuzelage}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
        />
        <mesh
          name='PROPELER_Cone_0'
          geometry={nodes.PROPELER_Cone_0.geometry}
          material={materials.Cone}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
        />
        <mesh
          name='EXHAUST_EXHAUST_0'
          geometry={nodes.EXHAUST_EXHAUST_0.geometry}
          material={materials.EXHAUST}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
        />
        <mesh
          name='CANNON_CANNON_0'
          geometry={nodes.CANNON_CANNON_0.geometry}
          material={materials.CANNON}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
        />
        <positionalAudio ref={airplaneSound} args={[listener]} />
        <positionalAudio ref={soundBackground} args={[listenerBackground]} />
      </group>
    </group>
  );
}

useGLTF.preload('./models/p-51/scene.glb');
