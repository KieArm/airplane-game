import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { DirectionalLight } from 'three';
import { plane } from '../../flight/planeState';
import { SUN_COLOR, SUN_DIRECTION } from '../../world/sun';

/** Half-size of the shadow box around the plane, metres. Small, so the plane's shadow stays crisp. */
const SHADOW_EXTENT = 80;
const SHADOW_DISTANCE = 600;

// Sunlight with a shadow box that follows the plane, so the plane casts a sharp shadow on the
// ground when flying low. The rest of the terrain's shading comes from the light direction itself.
export default function SunLight() {
  const light = useRef<DirectionalLight>(null);

  useEffect(() => {
    const current = light.current;
    if (!current) return;
    const camera = current.shadow.camera;
    camera.left = -SHADOW_EXTENT;
    camera.right = SHADOW_EXTENT;
    camera.top = SHADOW_EXTENT;
    camera.bottom = -SHADOW_EXTENT;
    camera.near = 1;
    camera.far = SHADOW_DISTANCE * 2;
    camera.updateProjectionMatrix();
    current.shadow.mapSize.set(2048, 2048);
    current.shadow.bias = -0.0005;
    current.shadow.normalBias = 0.5;
  }, []);

  useFrame(() => {
    const current = light.current;
    if (!current) return;
    current.position.copy(plane.position).addScaledVector(SUN_DIRECTION, SHADOW_DISTANCE);
    current.target.position.copy(plane.position);
    current.target.updateMatrixWorld();
  });

  return (
    <>
      <directionalLight ref={light} color={SUN_COLOR} intensity={3.1} castShadow />
      <hemisphereLight args={['#9fc2ea', '#4a5866', 0.22]} />
    </>
  );
}
