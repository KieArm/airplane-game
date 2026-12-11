import { Quaternion, Vector3 } from 'three';
import type { Rng } from './random';
import { randomBetween } from './random';
import { plane } from '../flight/planeState';
import { groundHeight } from '../world/ground';
import { ISLAND_HALF_SIZE } from '../world/worldConfig';

// One ring at a time: fly through it and the next appears somewhere ahead.

export const RING_RADIUS = 15;
export const RING_TUBE = 1.2;
const MIN_AHEAD = 450;
const MAX_AHEAD = 800;
/** Max angle off the plane's heading for the next ring, radians. */
const MAX_TURN = 1.1;
const MIN_HEIGHT_ABOVE_GROUND = 50;
const MAX_HEIGHT_ABOVE_GROUND = 200;
const SPAWN_LIMIT = ISLAND_HALF_SIZE - 200;
const RING_AXIS = new Vector3(0, 0, 1);

export interface Ring {
  centre: Vector3;
  /** Unit normal of the ring's plane: the direction to fly through it. */
  direction: Vector3;
  rotation: Quaternion;
  /** Increments each time a new ring spawns, so the view can react. */
  serial: number;
}

export const ring: Ring = {
  centre: new Vector3(),
  direction: new Vector3(0, 0, 1),
  rotation: new Quaternion(),
  serial: 0,
};

let rng: Rng = Math.random;

/** Places the next ring ahead of `from`, roughly along `heading`, kept over the island. */
function spawnRing(from: Vector3, heading: number): void {
  const angle = heading + randomBetween(rng, -MAX_TURN, MAX_TURN);
  const distance = randomBetween(rng, MIN_AHEAD, MAX_AHEAD);
  let x = from.x + Math.sin(angle) * distance;
  let z = from.z + Math.cos(angle) * distance;
  // Off the island? Pull it back towards the middle instead.
  if (Math.abs(x) > SPAWN_LIMIT || Math.abs(z) > SPAWN_LIMIT) {
    x = from.x * 0.3;
    z = from.z * 0.3;
  }
  const y = groundHeight(x, z) + RING_RADIUS + randomBetween(rng, MIN_HEIGHT_ABOVE_GROUND, MAX_HEIGHT_ABOVE_GROUND);

  ring.centre.set(x, y, z);
  // Face along the line of approach, so it can be flown straight through.
  ring.direction.set(x - from.x, 0, z - from.z).normalize();
  ring.rotation.setFromUnitVectors(RING_AXIS, ring.direction);
  ring.serial++;
}

export function startRings(seededRng: Rng): void {
  rng = seededRng;
  spawnRing(plane.position, Math.atan2(plane.forward.x, plane.forward.z));
}

const toPrevious = new Vector3();
const toCurrent = new Vector3();
const crossing = new Vector3();

/**
 * Returns true when the plane flew through the active ring this frame (and spawns the next).
 * Tests the whole movement segment, so speed or a slow frame can't skip a ring.
 */
export function updateRings(): boolean {
  const before = ring.direction.dot(toPrevious.subVectors(plane.previousPosition, ring.centre));
  const after = ring.direction.dot(toCurrent.subVectors(plane.position, ring.centre));
  if (before === after || Math.sign(before) === Math.sign(after)) return false;

  crossing.lerpVectors(plane.previousPosition, plane.position, before / (before - after));
  if (crossing.distanceTo(ring.centre) >= RING_RADIUS) return false;

  spawnRing(ring.centre, Math.atan2(plane.forward.x, plane.forward.z));
  return true;
}

export function distanceToRing(): number {
  return plane.position.distanceTo(ring.centre);
}
