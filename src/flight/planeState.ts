import { Vector3 } from 'three';

export interface PlaneState {
  position: Vector3;
  /** Position at the start of the last update, for swept hit tests. */
  previousPosition: Vector3;
  /** Local axes in world space: right, up, forward (the plane flies along +forward). */
  right: Vector3;
  up: Vector3;
  forward: Vector3;
  /** Angular velocities in radians per 60 fps frame. */
  rollVelocity: number;
  pitchVelocity: number;
  yawVelocity: number;
  /** Turbo charge, 0..1. */
  turbo: number;
  /** Cruise speed in world units per 60 fps frame, excluding turbo. */
  cruiseSpeed: number;
  /** Total speed last update, world units per 60 fps frame. */
  currentSpeed: number;
}

export const START_POSITION = new Vector3(0, 0, -4.5);
export const BASE_SPEED = 0.001;

// The single plane in the game. Mutated every frame by the flight model, read by the camera,
// targets, HUD and effects. Deliberately kept outside React so frames don't cause re-renders.
export const plane: PlaneState = {
  position: START_POSITION.clone(),
  previousPosition: START_POSITION.clone(),
  right: new Vector3(1, 0, 0),
  up: new Vector3(0, 1, 0),
  forward: new Vector3(0, 0, 1),
  rollVelocity: 0,
  pitchVelocity: 0,
  yawVelocity: 0,
  turbo: 0,
  cruiseSpeed: BASE_SPEED,
  currentSpeed: 0,
};

export function resetPlane(): void {
  plane.position.copy(START_POSITION);
  plane.previousPosition.copy(START_POSITION);
  plane.right.set(1, 0, 0);
  plane.up.set(0, 1, 0);
  plane.forward.set(0, 0, 1);
  plane.rollVelocity = 0;
  plane.pitchVelocity = 0;
  plane.yawVelocity = 0;
  plane.turbo = 0;
  plane.cruiseSpeed = BASE_SPEED;
  plane.currentSpeed = 0;
}
