import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { Matrix4 } from 'three';
import type { Group, Material, Mesh, PerspectiveCamera } from 'three';
import type { GLTF } from 'three-stdlib';
import { updateFlight } from '../flight/flightModel';
import { BASE_SPEED, plane, resetPlane } from '../flight/planeState';
import { snapChaseCamera, updateChaseCamera } from '../camera/chaseCamera';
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
/** Longest frame we simulate in one step, so a tab switch doesn't teleport the plane. */
const MAX_FRAME_SECONDS = 0.1;

const planeMatrix = new Matrix4();

export default function Airplane() {
  const gameRunning = useGameStore((s) => s.gameRunning);
  const group = useRef<Group>(null);
  const { nodes, materials, animations } = useGLTF('./models/p-51/scene.glb') as PlaneGLTF;
  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    const propeller = actions[PROPELLER_ACTION];
    if (gameRunning) {
      propeller?.play();
    } else {
      propeller?.stop();
      resetPlane();
      snapChaseCamera();
    }
  }, [actions, gameRunning]);

  useFrame(({ camera }, delta) => {
    if (!group.current) return;
    const frames = Math.min(delta, MAX_FRAME_SECONDS) * 60;

    if (gameRunning) {
      updateFlight(frames);
      const airspeed = Math.round((plane.currentSpeed / BASE_SPEED) * 100);
      if (airspeed !== useGameStore.getState().airspeed) useGameStore.getState().setAirspeed(airspeed);
    }

    planeMatrix
      .makeBasis(plane.right, plane.up, plane.forward)
      .setPosition(plane.position.x, plane.position.y, plane.position.z);
    group.current.matrixAutoUpdate = false;
    group.current.matrix.copy(planeMatrix);
    group.current.matrixWorldNeedsUpdate = true;

    updateChaseCamera(camera as PerspectiveCamera, frames);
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
      </group>
    </group>
  );
}

useGLTF.preload('./models/p-51/scene.glb');
