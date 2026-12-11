import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { Matrix4 } from 'three';
import type { Group, Material, Mesh } from 'three';
import type { GLTF } from 'three-stdlib';
import { plane } from '../flight/planeState';
import { PLANE_MODEL_SCALE } from '../world/worldConfig';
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
const MODEL_URL = './models/p-51/scene.glb';
/** The model is Draco-compressed; its decoder is served from our own site (copied from three.js),
 * not fetched from Google's CDN, which is drei's default. */
const DRACO_DECODER_PATH = './draco/';

const planeMatrix = new Matrix4();

// Draws the plane wherever the flight model (driven by GameLoop) has put it.
export default function Airplane() {
  const flying = useGameStore((s) => s.phase === 'playing');
  const group = useRef<Group>(null);
  const { nodes, materials, animations } = useGLTF(MODEL_URL, DRACO_DECODER_PATH) as unknown as PlaneGLTF;
  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    const propeller = actions[PROPELLER_ACTION];
    if (flying) propeller?.play();
    else propeller?.stop();
  }, [actions, flying]);

  useFrame(() => {
    if (!group.current) return;
    planeMatrix
      .makeBasis(plane.left, plane.up, plane.forward)
      .setPosition(plane.position.x, plane.position.y, plane.position.z);
    group.current.matrixAutoUpdate = false;
    group.current.matrix.copy(planeMatrix);
    group.current.matrixWorldNeedsUpdate = true;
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

useGLTF.preload(MODEL_URL, DRACO_DECODER_PATH);
