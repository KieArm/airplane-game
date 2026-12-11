import { Matrix4, Quaternion } from 'three';
import type { PerspectiveCamera } from 'three';
import { plane } from '../flight/planeState';
import { easeOutQuad } from '../flight/easing';
import { groundHeight } from '../world/ground';

const BASE_FOV = 50;
const TURBO_EXTRA_FOV = 15;
/** How quickly the camera's rotation catches up with the plane's (per second). */
const ROTATION_FOLLOW = 3;
/** Minimum height of the camera above the ground, metres. */
const CAMERA_CLEARANCE = 3;

const planeRotation = new Matrix4();
const targetQuaternion = new Quaternion();
const delayedQuaternion = new Quaternion();
const delayedRotation = new Matrix4();
const tilt = new Matrix4().makeRotationX(0.2);
const turnAround = new Matrix4().makeRotationY(Math.PI);
/** Behind and slightly above the plane, about three wingspans back. */
const offset = new Matrix4().makeTranslation(0, 1.8, 36);
const cameraMatrix = new Matrix4();

export function snapChaseCamera(): void {
  planeRotation.makeBasis(plane.left, plane.up, plane.forward);
  delayedQuaternion.setFromRotationMatrix(planeRotation);
}

export function updateChaseCamera(camera: PerspectiveCamera, dt: number): void {
  planeRotation.makeBasis(plane.left, plane.up, plane.forward);
  targetQuaternion.setFromRotationMatrix(planeRotation);
  delayedQuaternion.slerp(targetQuaternion, 1 - Math.exp(-ROTATION_FOLLOW * dt));
  delayedRotation.makeRotationFromQuaternion(delayedQuaternion);

  cameraMatrix
    .makeTranslation(plane.position.x, plane.position.y, plane.position.z)
    .multiply(delayedRotation)
    .multiply(tilt)
    .multiply(turnAround)
    .multiply(offset);

  // Keep the camera out of the hillside when flying low.
  const e = cameraMatrix.elements;
  e[13] = Math.max(e[13], groundHeight(e[12], e[14]) + CAMERA_CLEARANCE);

  camera.matrixAutoUpdate = false;
  camera.matrix.copy(cameraMatrix);
  camera.matrixWorldNeedsUpdate = true;

  const fov = BASE_FOV + easeOutQuad(plane.turbo) * TURBO_EXTRA_FOV;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}
