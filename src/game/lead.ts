import { Vector3 } from 'three';
import type { Target } from './targets';
import { BLIMP_ORBIT_SPEED } from './targets';
import { MUZZLE_SPEED } from './bullets';
import { plane } from '../flight/planeState';

// Where to aim at a moving target: the point where a bullet fired now along the nose would meet
// it. Bullets fly straight at muzzle speed plus the plane's airspeed (see `updateGun`).

/** Beyond this the marker isn't shown: too far to hit, and it would clutter the view. */
const LEAD_RANGE = 1000;

const velocity = new Vector3();
const offset = new Vector3();

/** A blimp travels along its orbit at a steady speed, facing its direction of travel. */
function targetVelocity(target: Target, out: Vector3): Vector3 {
  if (target.kind !== 'blimp') return out.set(0, 0, 0);
  return out.set(Math.sin(target.heading), 0, Math.cos(target.heading)).multiplyScalar(BLIMP_ORBIT_SPEED);
}

/**
 * Writes the aim point for `target` into `out`. Returns false when there's none to show: out of
 * range, or no interception possible.
 */
export function leadPoint(target: Target, out: Vector3): boolean {
  offset.subVectors(target.position, plane.position);
  if (offset.length() > LEAD_RANGE) return false;
  targetVelocity(target, velocity);
  const bulletSpeed = MUZZLE_SPEED + plane.airspeed;

  // Solve |offset + velocity * t| = bulletSpeed * t for the flight time t (a quadratic in t).
  const a = velocity.lengthSq() - bulletSpeed * bulletSpeed;
  const b = 2 * offset.dot(velocity);
  const c = offset.lengthSq();
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0 || a === 0) return false;
  // a < 0 (bullets are far faster than blimps), so this root is the positive one.
  const time = (-b - Math.sqrt(discriminant)) / (2 * a);
  if (time <= 0) return false;
  out.copy(target.position).addScaledVector(velocity, time);
  return true;
}
