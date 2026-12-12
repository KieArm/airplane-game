import { Quaternion, Vector3 } from 'three';
import type { Rng } from './random';
import { randomBetween } from './random';
import { plane } from '../flight/planeState';
import { groundHeight } from '../world/ground';
import { ISLAND_HALF_SIZE } from '../world/worldConfig';

// A chain of rings: the active one, plus a preview of the one after it so you can plan your line.
// Fly through the active ring and the preview becomes active, with a new preview beyond it.

export const RING_RADIUS = 20;
export const RING_TUBE = 1.6;
/** Flying through within this distance of the centre is a clean pass (bonus points), metres. */
export const CLEAN_RING_RADIUS = RING_RADIUS * 0.35;
const MIN_AHEAD = 600;
const MAX_AHEAD = 1000;
/** Max angle off the line of approach for the next ring, radians. */
const MAX_TURN = 1.0;
const MIN_HEIGHT_ABOVE_GROUND = 50;
const MAX_HEIGHT_ABOVE_GROUND = 180;
const SPAWN_LIMIT = ISLAND_HALF_SIZE - 200;
const RING_AXIS = new Vector3(0, 0, 1);

export interface Ring {
  centre: Vector3;
  /** Unit normal of the ring's plane: the direction to fly through it. */
  direction: Vector3;
  rotation: Quaternion;
}

function createRing(): Ring {
  return { centre: new Vector3(), direction: new Vector3(0, 0, 1), rotation: new Quaternion() };
}

export const activeRing: Ring = createRing();
export const nextRing: Ring = createRing();

let rng: Rng = Math.random;
/** Increments every time a ring is cleared; views use it to react. */
export let ringsCleared = 0;

/** Candidate spots tried per ring; the first one that's clear and not too steep is used. */
const PLACEMENT_TRIES = 12;
/** Height to keep above the ground under the straight line between rings, metres. */
const APPROACH_CLEARANCE = 40;
/** Distance past the ring that must be clear to fly out of it, metres. */
const EXIT_DISTANCE = 200;
const EXIT_CLEARANCE = 30;
/** Climb or dive between rings that still feels fair, metres. */
const MAX_FAIR_CLIMB = 220;
const PATH_SAMPLES = 24;

interface Placement {
  x: number;
  y: number;
  z: number;
}

/**
 * The lowest the ring centre can be so the straight line from `from` clears every ridge between,
 * and the plane can fly on out of it without hitting anything.
 */
function lowestClearHeight(from: Vector3, x: number, z: number): number {
  let lowest = groundHeight(x, z) + RING_RADIUS + MIN_HEIGHT_ABOVE_GROUND;
  // The line's height at fraction t is from.y + (y - from.y) * t; it must clear the ground there.
  // Starts a little way out: right after the previous ring the ground is known to be clear.
  for (let s = 2; s <= PATH_SAMPLES; s++) {
    const t = s / PATH_SAMPLES;
    const ground = groundHeight(from.x + (x - from.x) * t, from.z + (z - from.z) * t);
    lowest = Math.max(lowest, from.y + (ground + APPROACH_CLEARANCE - from.y) / t);
  }
  const length = Math.hypot(x - from.x, z - from.z);
  for (let d = 20; d <= EXIT_DISTANCE; d += 20) {
    const ground = groundHeight(x + ((x - from.x) / length) * d, z + ((z - from.z) / length) * d);
    lowest = Math.max(lowest, ground + EXIT_CLEARANCE + RING_RADIUS);
  }
  return lowest;
}

function candidate(from: Vector3, heading: number): Placement {
  const angle = heading + randomBetween(rng, -MAX_TURN, MAX_TURN);
  const distance = randomBetween(rng, MIN_AHEAD, MAX_AHEAD);
  let x = from.x + Math.sin(angle) * distance;
  let z = from.z + Math.cos(angle) * distance;
  // Off the island? Pull it back towards the middle instead.
  if (Math.abs(x) > SPAWN_LIMIT || Math.abs(z) > SPAWN_LIMIT) {
    x = from.x * 0.3;
    z = from.z * 0.3;
  }
  const preferred = groundHeight(x, z) + RING_RADIUS + randomBetween(rng, MIN_HEIGHT_ABOVE_GROUND, MAX_HEIGHT_ABOVE_GROUND);
  return { x, y: Math.max(preferred, lowestClearHeight(from, x, z)), z };
}

/** Places `ring` ahead of `from`, roughly along `heading`, kept over the island and reachable. */
function placeRing(ring: Ring, from: Vector3, heading: number): void {
  let best = candidate(from, heading);
  for (let i = 1; i < PLACEMENT_TRIES && Math.abs(best.y - from.y) > MAX_FAIR_CLIMB; i++) {
    const next = candidate(from, heading);
    if (Math.abs(next.y - from.y) < Math.abs(best.y - from.y)) best = next;
  }
  const { x, y, z } = best;

  ring.centre.set(x, y, z);
  // Face along the line of approach, so it can be flown straight through.
  ring.direction.set(x - from.x, 0, z - from.z).normalize();
  ring.rotation.setFromUnitVectors(RING_AXIS, ring.direction);
}

function headingOf(direction: Vector3): number {
  return Math.atan2(direction.x, direction.z);
}

export function startRings(seededRng: Rng): void {
  rng = seededRng;
  ringsCleared = 0;
  placeRing(activeRing, plane.position, headingOf(plane.forward));
  placeRing(nextRing, activeRing.centre, headingOf(activeRing.direction));
}

const toPrevious = new Vector3();
const toCurrent = new Vector3();
const crossing = new Vector3();

/**
 * When the plane flew through the active ring this frame, advances the chain and returns how far
 * from the ring's centre it crossed, metres; otherwise null. Tests the whole movement segment, so
 * speed or a slow frame can't skip a ring.
 */
export function updateRings(): number | null {
  const ring = activeRing;
  const before = ring.direction.dot(toPrevious.subVectors(plane.previousPosition, ring.centre));
  const after = ring.direction.dot(toCurrent.subVectors(plane.position, ring.centre));
  if (before === after || Math.sign(before) === Math.sign(after)) return null;

  crossing.lerpVectors(plane.previousPosition, plane.position, before / (before - after));
  const offCentre = crossing.distanceTo(ring.centre);
  if (offCentre >= RING_RADIUS) return null;

  activeRing.centre.copy(nextRing.centre);
  activeRing.direction.copy(nextRing.direction);
  activeRing.rotation.copy(nextRing.rotation);
  placeRing(nextRing, activeRing.centre, headingOf(activeRing.direction));
  ringsCleared++;
  return offCentre;
}

export function distanceToRing(): number {
  return plane.position.distanceTo(activeRing.centre);
}
