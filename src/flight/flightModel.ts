import { Vector3 } from 'three';
import type { Controls } from '../input/controls';
import { plane } from './planeState';
import { easeOutQuad } from './easing';
import { BOUNDARY_RADIUS } from '../world/worldConfig';
import useGameStore from '../store/store';

// Arcade flight: no rigid-body physics, just a few rules that give the plane weight.
// - Airspeed chases a throttle target (cruise, brake or turbo), and gravity along the nose
//   means diving gains speed and climbing bleeds it.
// - Lift grows with airspeed squared. Below stall speed the plane sinks, the nose drops and
//   the controls go soft.
// - Banking turns the plane (bank-to-turn), so roll + pull is how you turn, like a real plane.
// All rates are per second, so the feel is the same at any frame rate.

export const CRUISE_SPEED = 48;
const BRAKE_SPEED = 26;
export const TURBO_SPEED = 85;
export const STALL_SPEED = 22;
const GRAVITY = 9.81;
/** How quickly airspeed closes on the throttle target (per second). */
const THRUST_RESPONSE = 0.35;
/** How quickly speed above the target (after turbo or a dive) bleeds off (per second). */
const DRAG_RESPONSE = 0.9;
/** Engine acceleration caps, m/s². Cruise thrust is below g, so a vertical climb bleeds speed and ends in a stall (turbo can hold one). */
const MAX_THRUST_ACCELERATION = 5;
const MAX_TURBO_THRUST_ACCELERATION = 10;
const MAX_DRAG_DECELERATION = 15;
/** The brake is an arcade airbrake: it bites immediately rather than waiting on drag. */
const BRAKE_RESPONSE = 2.5;
const MAX_BRAKE_DECELERATION = 30;
/** Fastest sink rate with no lift at all. */
const MAX_SINK_RATE = 30;

const MAX_ROLL_RATE = 1.6;
const MAX_PITCH_RATE = 0.8;
const MAX_YAW_RATE = 0.35;
/** How quickly control rates follow the keys (per second). */
const CONTROL_RESPONSE = 8;
/** Turn rate from bank-to-turn at 90 degrees of bank, radians per second. */
const BANK_TURN_RATE = 0.7;
/** How quickly the wings roll back towards level with no roll input, radians per second at 90 degrees of bank. */
const AUTO_LEVEL_RATE = 0.6;
/** Roll input (0..1) below which the wings level themselves: a resting thumb is never exactly centred. */
const AUTO_LEVEL_INPUT = 0.1;
/** How hard a stalled plane's nose drops, radians per second. */
const STALL_NOSE_DROP = 1.2;
/** How hard the boundary steers the plane back, radians per second. */
const BOUNDARY_TURN_RATE = 0.6;

const TURBO_CHARGE_RATE = 0.8;
const TURBO_DECAY_RATE = 3;

const WORLD_UP = new Vector3(0, 1, 0);
const WORLD_DOWN = new Vector3(0, -1, 0);
const axis = new Vector3();
const toCentre = new Vector3();

function approach(current: number, target: number, response: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-response * dt));
}

function rotatePlane(around: Vector3, angle: number): void {
  if (angle === 0) return;
  plane.left.applyAxisAngle(around, angle);
  plane.up.applyAxisAngle(around, angle);
  plane.forward.applyAxisAngle(around, angle);
}

/**
 * Rotates the nose towards `direction` (world space) by up to `angle` radians. When the nose points
 * straight away from `direction` there is no unique turn axis, so it turns about `fallbackAxis`.
 */
function turnNoseTowards(direction: Vector3, angle: number, fallbackAxis: Vector3): void {
  axis.crossVectors(plane.forward, direction);
  const sin = axis.length();
  const cos = plane.forward.dot(direction);
  if (sin < 1e-3) {
    if (cos > 0) return;
    rotatePlane(fallbackAxis, angle);
    return;
  }
  rotatePlane(axis.divideScalar(sin), Math.min(angle, Math.atan2(sin, cos)));
}

/** 0 when stalled, 1 at or above stall speed: lift is proportional to airspeed squared. */
export function liftRatio(): number {
  return Math.min(1, (plane.airspeed / STALL_SPEED) ** 2);
}

/** Returns true while the plane is outside the play area and being turned back. */
export function updateFlight(dt: number, controls: Controls): boolean {
  const lift = liftRatio();
  const authority = 0.35 + 0.65 * lift;

  // Controls set target rates; rates ease towards them.
  const rollInput = controls.roll;
  const pitchDirection = useGameStore.getState().settings.invertPitch ? -1 : 1;
  const pitchInput = controls.pitch * pitchDirection;
  const yawInput = controls.yaw;
  plane.rollRate = approach(plane.rollRate, rollInput * MAX_ROLL_RATE * authority, CONTROL_RESPONSE, dt);
  plane.pitchRate = approach(plane.pitchRate, pitchInput * MAX_PITCH_RATE * authority, CONTROL_RESPONSE, dt);
  plane.yawRate = approach(plane.yawRate, yawInput * MAX_YAW_RATE * authority, CONTROL_RESPONSE, dt);

  rotatePlane(plane.forward, plane.rollRate * dt);
  rotatePlane(plane.up, plane.yawRate * dt);
  rotatePlane(plane.left, plane.pitchRate * dt);

  // Bank-to-turn: with the left wing raised (banked right) the plane turns right, and vice versa.
  rotatePlane(WORLD_UP, -plane.left.y * BANK_TURN_RATE * lift * dt);

  // Auto-level: with no roll input, the wings drift back to level (only while the right way up).
  if (Math.abs(rollInput) < AUTO_LEVEL_INPUT && plane.up.y > 0) rotatePlane(plane.forward, -plane.left.y * AUTO_LEVEL_RATE * dt);

  // Stall: the nose falls towards the ground.
  if (lift < 1) turnNoseTowards(WORLD_DOWN, (1 - lift) * STALL_NOSE_DROP * dt, plane.left);

  // Boundary: steer back towards the island.
  toCentre.set(-plane.position.x, 0, -plane.position.z);
  const outOfBounds = toCentre.length() > BOUNDARY_RADIUS;
  if (outOfBounds) turnNoseTowards(toCentre.normalize(), BOUNDARY_TURN_RATE * dt, WORLD_UP);

  plane.left.normalize();
  plane.up.normalize();
  plane.forward.normalize();

  // Throttle and turbo.
  if (controls.turbo) {
    plane.turbo = Math.min(plane.turbo + TURBO_CHARGE_RATE * dt, 1);
  } else {
    plane.turbo = approach(plane.turbo, 0, TURBO_DECAY_RATE, dt);
  }
  const braking = controls.brake;
  const throttleSpeed = braking ? BRAKE_SPEED : CRUISE_SPEED;
  const targetSpeed = throttleSpeed + (TURBO_SPEED - throttleSpeed) * easeOutQuad(plane.turbo);

  // Airspeed: thrust/drag pull it towards the target; gravity along the nose adds or removes speed.
  const maxThrust = MAX_THRUST_ACCELERATION + (MAX_TURBO_THRUST_ACCELERATION - MAX_THRUST_ACCELERATION) * plane.turbo;
  const overspeed = plane.airspeed > targetSpeed;
  const response = braking ? BRAKE_RESPONSE : overspeed ? DRAG_RESPONSE : THRUST_RESPONSE;
  const maxDeceleration = braking ? MAX_BRAKE_DECELERATION : MAX_DRAG_DECELERATION;
  const thrust = Math.min(Math.max((targetSpeed - plane.airspeed) * response, -maxDeceleration), maxThrust);
  plane.airspeed += thrust * dt;
  plane.airspeed = Math.max(0, plane.airspeed - GRAVITY * plane.forward.y * dt);

  plane.sinkRate = approach(plane.sinkRate, (1 - lift) * MAX_SINK_RATE, 2, dt);

  plane.previousPosition.copy(plane.position);
  plane.position.addScaledVector(plane.forward, plane.airspeed * dt);
  plane.position.y -= plane.sinkRate * dt;

  return outOfBounds;
}
