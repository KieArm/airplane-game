import { Vector3 } from 'three';
import { plane } from './planeState';
import { groundHeight, solidHeight } from '../world/ground';

// A crash is pure show: the plane keeps some momentum, spins, and bounces along the ground
// until it settles. The game phase has already switched to 'crashed' when this runs.

/** How close (metres) the plane's centre can get to the ground before it counts as a crash. */
export const CRASH_CLEARANCE = 2.5;
/**
 * How far to each side of the plane's centre a tree still hits it, metres: the fuselage and inner
 * wings (the wingspan is about 11 m, so a wingtip brushing a tree is let off). Trees are thin, so
 * checking the centre alone let the plane fly through their tops.
 */
const TREE_REACH = 3.5;
const GRAVITY = 9.81;
const BOUNCE = 0.35;
const GROUND_FRICTION = 0.6;
const SPIN_DAMPING = 0.5;

const velocity = new Vector3();
const spin = new Vector3();

export function hasHitGround(): boolean {
  const { x, y, z } = plane.position;
  return y - CRASH_CLEARANCE < solidHeight(x, z, TREE_REACH);
}

export function startCrash(): void {
  velocity.copy(plane.forward).multiplyScalar(plane.airspeed * 0.5);
  velocity.y = Math.abs(velocity.y) * 0.3 + 8;
  spin.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 10);
  plane.airspeed = 0;
  plane.turbo = 0;
}

export function updateCrash(dt: number): void {
  velocity.y -= GRAVITY * dt;
  plane.previousPosition.copy(plane.position);
  plane.position.addScaledVector(velocity, dt);

  const floor = groundHeight(plane.position.x, plane.position.z) + 1;
  if (plane.position.y < floor) {
    plane.position.y = floor;
    velocity.y = Math.abs(velocity.y) * BOUNCE;
    velocity.x *= GROUND_FRICTION;
    velocity.z *= GROUND_FRICTION;
    spin.multiplyScalar(SPIN_DAMPING);
  }

  const damping = Math.exp(-0.3 * dt);
  spin.multiplyScalar(damping);
  plane.left.applyAxisAngle(plane.forward, spin.z * dt);
  plane.up.applyAxisAngle(plane.forward, spin.z * dt);
  plane.forward.applyAxisAngle(plane.up, spin.y * dt);
  plane.left.applyAxisAngle(plane.up, spin.y * dt);
  plane.up.applyAxisAngle(plane.left, spin.x * dt);
  plane.forward.applyAxisAngle(plane.left, spin.x * dt);
  plane.left.normalize();
  plane.up.normalize();
  plane.forward.normalize();
}
