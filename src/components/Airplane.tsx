import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { Matrix4 } from 'three';
import type { Group, Material, Mesh, PerspectiveCamera } from 'three';
import type { GLTF } from 'three-stdlib';
import { CRUISE_SPEED, updateFlight } from '../flight/flightModel';
import { plane, resetPlane } from '../flight/planeState';
import { hasHitGround, startCrash, updateCrash } from '../flight/crash';
import { PLANE_MODEL_SCALE } from '../world/worldConfig';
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

function publishHud(outOfBounds: boolean): void {
  const store = useGameStore.getState();
  const airspeed = Math.round((plane.airspeed * 3.6) / 5) * 5;
  if (airspeed !== store.airspeed) store.setAirspeed(airspeed);
  if (outOfBounds !== store.outOfBounds) store.setOutOfBounds(outOfBounds);
}

export default function Airplane() {
  const phase = useGameStore((s) => s.phase);
  const group = useRef<Group>(null);
  const { nodes, materials, animations } = useGLTF('./models/p-51/scene.glb') as PlaneGLTF;
  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    const propeller = actions[PROPELLER_ACTION];
    if (phase === 'playing') {
      resetPlane(CRUISE_SPEED);
      snapChaseCamera();
      propeller?.play();
    } else if (phase === 'menu') {
      resetPlane(0);
      snapChaseCamera();
      propeller?.stop();
    } else {
      propeller?.stop();
    }
  }, [actions, phase]);

  useFrame(({ camera }, delta) => {
    if (!group.current) return;
    const dt = Math.min(delta, MAX_FRAME_SECONDS);

    if (phase === 'playing') {
      const outOfBounds = updateFlight(dt);
      publishHud(outOfBounds);
      if (hasHitGround()) {
        startCrash();
        publishHud(false);
        useGameStore.getState().setPhase('crashed');
      }
    } else if (phase === 'crashed') {
      updateCrash(dt);
    }

    planeMatrix
      .makeBasis(plane.left, plane.up, plane.forward)
      .setPosition(plane.position.x, plane.position.y, plane.position.z);
    group.current.matrixAutoUpdate = false;
    group.current.matrix.copy(planeMatrix);
    group.current.matrixWorldNeedsUpdate = true;

    updateChaseCamera(camera as PerspectiveCamera, dt);
  });

  return (
    <group ref={group}>
      <group dispose={null} scale={PLANE_MODEL_SCALE}>
        <group name='RootNode'>
          <group name='propeler' position={[0, 0.093, 377.462]} rotation={[-Math.PI / 2, 0, 0]} scale={100}>
            <mesh name='propeler_BLADES_0' castShadow geometry={nodes.propeler_BLADES_0.geometry} material={materials.BLADES} />
          </group>
        </group>
        <mesh
          name='WINGS_Wings_0'
          geometry={nodes.WINGS_Wings_0.geometry}
          material={materials.Wings}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
          castShadow
        />
        <mesh
          name='FUZELAGE_Fuzelage_0'
          geometry={nodes.FUZELAGE_Fuzelage_0.geometry}
          material={materials.Fuzelage}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
          castShadow
        />
        <mesh
          name='PROPELER_Cone_0'
          geometry={nodes.PROPELER_Cone_0.geometry}
          material={materials.Cone}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
          castShadow
        />
        <mesh
          name='EXHAUST_EXHAUST_0'
          geometry={nodes.EXHAUST_EXHAUST_0.geometry}
          material={materials.EXHAUST}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
          castShadow
        />
        <mesh
          name='CANNON_CANNON_0'
          geometry={nodes.CANNON_CANNON_0.geometry}
          material={materials.CANNON}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={100}
          castShadow
        />
      </group>
    </group>
  );
}

useGLTF.preload('./models/p-51/scene.glb');
