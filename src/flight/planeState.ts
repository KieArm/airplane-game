import { Vector3 } from 'three';

export interface PlaneState {
  position: Vector3;
  /** Position at the start of the last update, for swept hit tests. */
  previousPosition: Vector3;
  /**
   * Local axes in world space. The model's +X is its left wing (the camera looks at it from
   * behind), +Y is up and +Z is the nose.
   */
  left: Vector3;
  up: Vector3;
  forward: Vector3;
  /** Angular velocities in radians per second, about the plane's own axes. */
  rollRate: number;
  pitchRate: number;
  yawRate: number;
  /** Airspeed along `forward`, metres per second. */
  airspeed: number;
  /** Extra downward speed when lift can't hold the plane up, metres per second. */
  sinkRate: number;
  /** Turbo charge, 0..1. */
  turbo: number;
}

export const START_POSITION = new Vector3(0, 300, -1900);
export const START_FORWARD = new Vector3(0, 0, 1);

export const plane: PlaneState = {
  position: START_POSITION.clone(),
  previousPosition: START_POSITION.clone(),
  left: new Vector3(1, 0, 0),
  up: new Vector3(0, 1, 0),
  forward: START_FORWARD.clone(),
  rollRate: 0,
  pitchRate: 0,
  yawRate: 0,
  airspeed: 0,
  sinkRate: 0,
  turbo: 0,
};

export function resetPlane(airspeed: number): void {
  plane.position.copy(START_POSITION);
  plane.previousPosition.copy(START_POSITION);
  plane.left.set(1, 0, 0);
  plane.up.set(0, 1, 0);
  plane.forward.copy(START_FORWARD);
  plane.rollRate = 0;
  plane.pitchRate = 0;
  plane.yawRate = 0;
  plane.airspeed = airspeed;
  plane.sinkRate = 0;
  plane.turbo = 0;
}
