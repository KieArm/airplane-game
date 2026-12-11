import { Vector3 } from 'three';
import { plane } from '../flight/planeState';
import { groundHeight } from '../world/ground';
import type { Target } from './targets';
import { TARGET_KINDS, hitSphereCentre, targets } from './targets';

export const MAX_BULLETS = 120;
const FIRE_INTERVAL = 1 / 12;
export const MUZZLE_SPEED = 650;
const LIFETIME = 1.4;
/** Extra hit radius, so near misses still count. Arcade generosity. */
const AIM_ASSIST = 2;
/** Wing cannon positions relative to the plane: sideways (left wing +), up, forward. */
export const MUZZLES = [new Vector3(2.6, -0.4, 2), new Vector3(-2.6, -0.4, 2)];

export interface Bullet {
  active: boolean;
  position: Vector3;
  previous: Vector3;
  velocity: Vector3;
  age: number;
  /** Metres flown since leaving the gun (the tracer's tail never reaches back past the muzzle). */
  travelled: number;
}

export const bullets: Bullet[] = Array.from({ length: MAX_BULLETS }, () => ({
  active: false,
  position: new Vector3(),
  previous: new Vector3(),
  velocity: new Vector3(),
  age: 0,
  travelled: 0,
}));

let cooldown = 0;
let nextMuzzle = 0;
let nextSlot = 0;

export function clearBullets(): void {
  for (const bullet of bullets) bullet.active = false;
  cooldown = 0;
}

/** Fires from alternating wing cannons while `triggerHeld`. Returns the muzzle that fired, or -1. */
export function updateGun(dt: number, triggerHeld: boolean): number {
  cooldown -= dt;
  if (!triggerHeld || cooldown > 0) return -1;
  cooldown = FIRE_INTERVAL;

  const muzzleIndex = nextMuzzle;
  const muzzle = MUZZLES[muzzleIndex];
  nextMuzzle = (nextMuzzle + 1) % MUZZLES.length;
  const bullet = bullets[nextSlot];
  nextSlot = (nextSlot + 1) % MAX_BULLETS;

  bullet.active = true;
  bullet.age = 0;
  bullet.travelled = 0;
  bullet.position
    .copy(plane.position)
    .addScaledVector(plane.left, muzzle.x)
    .addScaledVector(plane.up, muzzle.y)
    .addScaledVector(plane.forward, muzzle.z);
  bullet.previous.copy(bullet.position);
  bullet.velocity.copy(plane.forward).multiplyScalar(MUZZLE_SPEED + plane.airspeed);
  return muzzleIndex;
}

const segment = new Vector3();
const toCentre = new Vector3();

/** True when the segment previous -> position passes within `radius` of `centre`. */
function segmentHitsSphere(previous: Vector3, position: Vector3, centre: Vector3, radius: number): boolean {
  segment.subVectors(position, previous);
  const lengthSq = segment.lengthSq();
  toCentre.subVectors(centre, previous);
  const t = lengthSq > 0 ? Math.min(Math.max(toCentre.dot(segment) / lengthSq, 0), 1) : 0;
  return toCentre.addScaledVector(segment, -t).lengthSq() < radius * radius;
}

export function segmentHitsTarget(previous: Vector3, position: Vector3, target: Target, extraRadius: number): boolean {
  const spheres = TARGET_KINDS[target.kind].spheres;
  for (let i = 0; i < spheres.length; i++) {
    if (segmentHitsSphere(previous, position, hitSphereCentre(target, i), spheres[i].radius + extraRadius)) return true;
  }
  return false;
}

/** Moves bullets and reports each target hit through `onHit`. */
export function updateBullets(dt: number, onHit: (target: Target, at: Vector3, velocity: Vector3) => void): void {
  for (const bullet of bullets) {
    if (!bullet.active) continue;
    bullet.age += dt;
    bullet.previous.copy(bullet.position);
    bullet.position.addScaledVector(bullet.velocity, dt);
    bullet.travelled += bullet.velocity.length() * dt;

    if (bullet.age > LIFETIME || bullet.position.y < groundHeight(bullet.position.x, bullet.position.z)) {
      bullet.active = false;
      continue;
    }

    for (const target of targets) {
      if (target.alive && segmentHitsTarget(bullet.previous, bullet.position, target, AIM_ASSIST)) {
        bullet.active = false;
        onHit(target, bullet.position, bullet.velocity);
        break;
      }
    }
  }
}
