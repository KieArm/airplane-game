import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { InstancedMesh } from 'three';
import type { TreePlacement } from '../../world/forest';
import { createTreeGeometry } from './treeGeometry';
const UP = new Vector3(0, 1, 0);

// The island's trees, all drawn in one call as instances of a single low-poly conifer. They don't
// cast shadows (thousands of extra shadow draws for little gain). Collision is in treeObstacles.
export default function Forest({ trees }: { trees: readonly TreePlacement[] }) {
  const geometry = useMemo(() => createTreeGeometry(), []);
  const material = useMemo(() => new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), []);
  const mesh = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const instances = mesh.current;
    if (!instances) return;
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    const position = new Vector3();
    const scale = new Vector3();
    trees.forEach((tree, i) => {
      rotation.setFromAxisAngle(UP, tree.rotation);
      matrix.compose(position.set(tree.x, tree.y, tree.z), rotation, scale.setScalar(tree.scale));
      instances.setMatrixAt(i, matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
  }, [trees]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  return <instancedMesh ref={mesh} args={[geometry, material, trees.length]} receiveShadow />;
}
