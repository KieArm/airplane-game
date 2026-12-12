import { Vector3 } from 'three';
import type { Rng } from './random';
import { pick, randomBetween } from './random';
import { randomIslandPoint } from '../world/spawning';
import { groundHeight } from '../world/ground';
import { ISLAND_HALF_SIZE } from '../world/worldConfig';

export type TargetKind = 'balloon' | 'blimp';

interface HitSphere {
  /** Offset from the target's origin: x sideways, y up, z along its heading. */
  offset: Vector3;
  radius: number;
}

interface TargetKindConfig {
  count: number;
  health: number;
  points: number;
  /** Flying into it: pops it (and scores), or crashes the plane. */
  onContact: 'pop' | 'crash';
  spheres: HitSphere[];
  /** Colour of the debris when it's destroyed. */
  debrisColor: string;
}

export const TARGET_KINDS: Record<TargetKind, TargetKindConfig> = {
  // Hot-air balloons: the origin is the envelope's widest point, the basket hangs 11.6 m below.
  balloon: {
    count: 14,
    health: 1,
    points: 50,
    onContact: 'pop',
    spheres: [
      { offset: new Vector3(0, 1, 0), radius: 6 },
      { offset: new Vector3(0, -4.5, 0), radius: 3.8 },
      { offset: new Vector3(0, -11.6, 0), radius: 1.4 },
    ],
    debrisColor: '#d8241c',
  },
  blimp: {
    count: 2,
    health: 8,
    points: 600,
    onContact: 'crash',
    spheres: [-12, -4, 4, 12].map((z) => ({ offset: new Vector3(0, 0, z), radius: 6.4 })),
    debrisColor: '#c7cbd1',
  },
};

export const BALLOON_COLORS = ['#d8241c', '#f2b51f', '#2a8ad8', '#3bb54a', '#e5569c', '#8f4fd6'];

const RESPAWN_DELAY = 8;
/** Respawned targets appear at least this far from the plane, so they don't pop in on top of it. */
const RESPAWN_MIN_DISTANCE = 600;
const BLIMP_ORBIT_SPEED = 12;
/** The wind the hot-air balloons drift on: its compass heading (radians) and their speed range, m/s. */
const WIND_HEADING = 1.1;
const BALLOON_MIN_DRIFT = 3;
const BALLOON_MAX_DRIFT = 6;
/** Balloons slowly rise and sink this far around their cruise height, metres, over about 40 s. */
const BALLOON_ALTITUDE_SWING = 12;
const BALLOON_ALTITUDE_RATE = 0.15;
/** Lowest a balloon's centre goes above the ground (its basket hangs about 12 m below), metres. */
const BALLOON_MIN_CLEARANCE = 40;
/** A balloon that drifts this far past the island's edge is moved back over it, metres. */
const BALLOON_DRIFT_LIMIT = ISLAND_HALF_SIZE + 300;
const windX = Math.sin(WIND_HEADING);
const windZ = Math.cos(WIND_HEADING);

export interface Target {
  id: number;
  kind: TargetKind;
  alive: boolean;
  health: number;
  position: Vector3;
  /** Heading angle around world up; 0 faces +Z. */
  heading: number;
  /** Seconds left of the white hit flash. */
  flash: number;
  respawnIn: number;
  color: string;
  /** Balloons bob around this point; blimps orbit it. */
  anchor: Vector3;
  orbitRadius: number;
  /** Radians along the orbit or bob cycle. */
  phase: number;
  /** Balloons: how fast the wind carries this one, m/s. */
  drift: number;
}

export const targets: Target[] = [];
let rng: Rng = Math.random;

const PLACEMENT_ATTEMPTS = 40;

function isGoodSpot(point: Vector3, avoid: Vector3 | null): boolean {
  return !avoid || point.distanceTo(avoid) >= RESPAWN_MIN_DISTANCE;
}

/** Picks a spot for the target. If no attempt finds a good one, the last candidate is used anyway. */
function placeTarget(target: Target, avoid: Vector3 | null): void {
  let point = randomIslandPoint(rng);
  for (let attempt = 1; attempt < PLACEMENT_ATTEMPTS && !isGoodSpot(point, avoid); attempt++) {
    point = randomIslandPoint(rng);
  }

  target.anchor.copy(point);
  target.heading = randomBetween(rng, 0, Math.PI * 2);
  target.phase = randomBetween(rng, 0, Math.PI * 2);
  if (target.kind === 'balloon') {
    target.anchor.y += randomBetween(rng, BALLOON_MIN_CLEARANCE, 160);
    target.drift = randomBetween(rng, BALLOON_MIN_DRIFT, BALLOON_MAX_DRIFT);
  }
  if (target.kind === 'blimp') {
    target.anchor.y += randomBetween(rng, 180, 260);
    target.orbitRadius = randomBetween(rng, 250, 450);
  }
  target.position.copy(target.anchor);
  target.alive = true;
  target.health = TARGET_KINDS[target.kind].health;
  target.flash = 0;
}

export function spawnTargets(seededRng: Rng): void {
  rng = seededRng;
  targets.length = 0;
  let id = 0;
  for (const kind of Object.keys(TARGET_KINDS) as TargetKind[]) {
    for (let i = 0; i < TARGET_KINDS[kind].count; i++) {
      const target: Target = {
        id: id++,
        kind,
        alive: true,
        health: 0,
        position: new Vector3(),
        heading: 0,
        flash: 0,
        respawnIn: 0,
        color: kind === 'balloon' ? pick(rng, BALLOON_COLORS) : '#ffffff',
        anchor: new Vector3(),
        orbitRadius: 0,
        phase: 0,
        drift: 0,
      };
      placeTarget(target, null);
      targets.push(target);
    }
  }
}

/** Drifts a hot-air balloon on the wind, rising and sinking slowly and never too near the ground. */
function updateBalloon(target: Target, dt: number, planePosition: Vector3): void {
  target.anchor.x += windX * target.drift * dt;
  target.anchor.z += windZ * target.drift * dt;
  if (Math.abs(target.anchor.x) > BALLOON_DRIFT_LIMIT || Math.abs(target.anchor.z) > BALLOON_DRIFT_LIMIT) {
    placeTarget(target, planePosition);
    return;
  }
  // Climb smoothly over rising ground rather than snapping up.
  const floor = groundHeight(target.anchor.x, target.anchor.z) + BALLOON_MIN_CLEARANCE + BALLOON_ALTITUDE_SWING;
  if (target.anchor.y < floor) target.anchor.y += (floor - target.anchor.y) * Math.min(1, dt * 0.5);
  target.phase += dt;
  const swing = Math.sin(target.phase * BALLOON_ALTITUDE_RATE) * BALLOON_ALTITUDE_SWING;
  const bob = Math.sin(target.phase * 0.8) * 1.5;
  target.position.set(target.anchor.x, target.anchor.y + swing + bob, target.anchor.z);
  target.heading += dt * 0.05;
}

export function updateTargets(dt: number, planePosition: Vector3): void {
  for (const target of targets) {
    target.flash = Math.max(0, target.flash - dt);
    if (!target.alive) {
      target.respawnIn -= dt;
      if (target.respawnIn <= 0) placeTarget(target, planePosition);
      continue;
    }

    if (target.kind === 'balloon') {
      updateBalloon(target, dt, planePosition);
    } else if (target.kind === 'blimp') {
      target.phase += (BLIMP_ORBIT_SPEED / target.orbitRadius) * dt;
      target.position.set(
        target.anchor.x + Math.cos(target.phase) * target.orbitRadius,
        target.anchor.y,
        target.anchor.z + Math.sin(target.phase) * target.orbitRadius
      );
      // Tangent to the circle, travelling in the direction of increasing phase.
      target.heading = Math.atan2(-Math.sin(target.phase), Math.cos(target.phase));
    }
  }
}

const sphereCentre = new Vector3();

/** World-space centre of one of the target's hit spheres. */
export function hitSphereCentre(target: Target, sphereIndex: number): Vector3 {
  const { offset } = TARGET_KINDS[target.kind].spheres[sphereIndex];
  const sin = Math.sin(target.heading);
  const cos = Math.cos(target.heading);
  return sphereCentre.set(
    target.position.x + offset.x * cos + offset.z * sin,
    target.position.y + offset.y,
    target.position.z - offset.x * sin + offset.z * cos
  );
}

/** Applies one hit. Returns true if this hit destroyed the target. */
export function damageTarget(target: Target, amount = 1): boolean {
  if (!target.alive) return false;
  target.health -= amount;
  // Blimps take many hits, so each one flashes a little longer to read clearly.
  target.flash = target.kind === 'blimp' ? 0.2 : 0.12;
  if (target.health > 0) return false;
  target.alive = false;
  target.respawnIn = RESPAWN_DELAY;
  return true;
}
