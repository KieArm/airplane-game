import { Matrix4, Quaternion } from 'three';
import type { PerspectiveCamera } from 'three';
import { plane } from '../flight/planeState';
import { easeOutQuad } from '../flight/easing';

const BASE_FOV = 45;
const TURBO_EXTRA_FOV = 15;
/** Share of the gap to the plane's rotation the camera closes each 60 fps frame. */
const ROTATION_FOLLOW = 0.05;

const planeRotation = new Matrix4();
const targetQuaternion = new Quaternion();
const delayedQuaternion = new Quaternion();
const delayedRotation = new Matrix4();
const tilt = new Matrix4().makeRotationX(0.2);
const turnAround = new Matrix4().makeRotationY(Math.PI);
const offset = new Matrix4().makeTranslation(0, 0.015, 0.3);
const cameraMatrix = new Matrix4();

export function snapChaseCamera(): void {
  planeRotation.makeBasis(plane.right, plane.up, plane.forward);
  delayedQuaternion.setFromRotationMatrix(planeRotation);
}

export function updateChaseCamera(camera: PerspectiveCamera, frames: number): void {
  planeRotation.makeBasis(plane.right, plane.up, plane.forward);
  targetQuaternion.setFromRotationMatrix(planeRotation);
  delayedQuaternion.slerp(targetQuaternion, 1 - Math.pow(1 - ROTATION_FOLLOW, frames));
  delayedRotation.makeRotationFromQuaternion(delayedQuaternion);

  cameraMatrix
    .makeTranslation(plane.position.x, plane.position.y, plane.position.z)
    .multiply(delayedRotation)
    .multiply(tilt)
    .multiply(turnAround)
    .multiply(offset);

  camera.matrixAutoUpdate = false;
  camera.matrix.copy(cameraMatrix);
  camera.matrixWorldNeedsUpdate = true;

  const fov = BASE_FOV + easeOutQuad(plane.turbo) * TURBO_EXTRA_FOV;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}
