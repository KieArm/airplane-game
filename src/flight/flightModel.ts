import { isKeyDown } from '../input/keyboard';
import { BASE_SPEED, plane, resetPlane } from './planeState';
import { easeOutQuad } from './easing';

// Constants are tuned per 60 fps frame (the original feel). `frames` scales them to the real
// frame time, so the plane flies the same at 30, 60 or 144 fps.
const MAX_ANGULAR_VELOCITY = 0.01;
const ANGULAR_DAMPING = 0.75;
const ROLL_ACCELERATION = 0.005;
const PITCH_ACCELERATION = 0.0015;
const YAW_ACCELERATION = 0.0015;

const BRAKE_SPEED = BASE_SPEED * 0.5;
const SPEED_RESPONSE = 0.1;
/** Extra speed at full turbo, on top of cruise speed. */
const TURBO_EXTRA_SPEED = BASE_SPEED * 2;
const TURBO_CHARGE_PER_FRAME = 0.02;
const TURBO_DECAY = 0.9;

function clampMagnitude(value: number, max: number): number {
  return Math.abs(value) > max ? Math.sign(value) * max : value;
}

export function updateFlight(frames: number): void {
  if (isKeyDown('r')) {
    resetPlane();
  }

  const damping = Math.pow(ANGULAR_DAMPING, frames);
  plane.rollVelocity = clampMagnitude(plane.rollVelocity * damping, MAX_ANGULAR_VELOCITY);
  plane.pitchVelocity = clampMagnitude(plane.pitchVelocity * damping, MAX_ANGULAR_VELOCITY);
  plane.yawVelocity = clampMagnitude(plane.yawVelocity * damping, MAX_ANGULAR_VELOCITY);

  if (isKeyDown('a')) plane.rollVelocity -= ROLL_ACCELERATION * frames;
  if (isKeyDown('d')) plane.rollVelocity += ROLL_ACCELERATION * frames;
  if (isKeyDown('s')) plane.pitchVelocity -= PITCH_ACCELERATION * frames;
  if (isKeyDown('w')) plane.pitchVelocity += PITCH_ACCELERATION * frames;
  if (isKeyDown('q')) plane.yawVelocity += YAW_ACCELERATION * frames;
  if (isKeyDown('e')) plane.yawVelocity -= YAW_ACCELERATION * frames;

  const { right, up, forward } = plane;
  right.applyAxisAngle(forward, plane.rollVelocity * frames);
  up.applyAxisAngle(forward, plane.rollVelocity * frames);

  right.applyAxisAngle(up, plane.yawVelocity * frames);
  forward.applyAxisAngle(up, plane.yawVelocity * frames);

  up.applyAxisAngle(right, plane.pitchVelocity * frames);
  forward.applyAxisAngle(right, plane.pitchVelocity * frames);

  right.normalize();
  up.normalize();
  forward.normalize();

  const targetCruise = isKeyDown(' ') ? BRAKE_SPEED : BASE_SPEED;
  plane.cruiseSpeed += (targetCruise - plane.cruiseSpeed) * (1 - Math.pow(1 - SPEED_RESPONSE, frames));

  if (isKeyDown('shift')) {
    plane.turbo = Math.min(plane.turbo + TURBO_CHARGE_PER_FRAME * frames, 1);
  } else {
    plane.turbo *= Math.pow(TURBO_DECAY, frames);
  }

  plane.currentSpeed = plane.cruiseSpeed + easeOutQuad(plane.turbo) * TURBO_EXTRA_SPEED;

  plane.previousPosition.copy(plane.position);
  plane.position.addScaledVector(forward, plane.currentSpeed * frames);
}
