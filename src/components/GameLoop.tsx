import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { CRUISE_SPEED, updateFlight } from '../flight/flightModel';
import { plane, resetPlane } from '../flight/planeState';
import { hasHitGround, startCrash, updateCrash } from '../flight/crash';
import { addCameraShake, snapChaseCamera, updateChaseCamera } from '../camera/chaseCamera';
import { isKeyDown, onKeyPress } from '../input/keyboard';
import { courseSeed, createRng } from '../game/random';
import type { Target } from '../game/targets';
import { TARGET_KINDS, damageTarget, spawnTargets, targets, updateTargets } from '../game/targets';
import { clearBullets, segmentHitsTarget, updateBullets, updateGun } from '../game/bullets';
import { distanceToRing, startRings, updateRings } from '../game/rings';
import { addTime, awardPoints, startSession, updateSession } from '../game/session';
import { burst, clearDebris, updateDebris } from '../game/debris';
import { playSfx } from '../audio/sfx';
import useGameStore, { publish } from '../store/store';

/** Longest frame we simulate in one step, so a tab switch doesn't teleport anything. */
const MAX_FRAME_SECONDS = 0.1;
const RING_POINTS = 100;
const RING_TIME_BONUS = 6;
/** Extra radius around the plane's centre for touching targets (about half the wingspan). */
const PLANE_CONTACT_RADIUS = 4;

function destroyTarget(target: Target, at: Vector3): void {
  const kind = TARGET_KINDS[target.kind];
  awardPoints(kind.points);
  const big = target.kind === 'blimp';
  burst(at, target.kind === 'balloon' ? target.color : kind.debrisColor, big ? 60 : 24, big ? 30 : 18, big ? 2.2 : 1);
  playSfx(target.kind === 'balloon' ? 'pop' : 'boom');
  addCameraShake(big ? 2 : 0.6);
}

function crashPlane(): void {
  burst(plane.position, '#3b3f45', 40, 20, 1.2, plane.forward.clone().multiplyScalar(plane.airspeed));
  playSfx('boom');
  addCameraShake(3);
  startCrash();
  publish({ outOfBounds: false });
  useGameStore.getState().setPhase('crashed');
}

/** Everything that happens while a run is in progress, in a fixed order. */
function updatePlaying(dt: number): void {
  const outOfBounds = updateFlight(dt);
  publish({ airspeed: Math.round((plane.airspeed * 3.6) / 5) * 5, outOfBounds });

  if (updateGun(dt, isKeyDown(' '))) playSfx('shot');
  updateBullets(dt, (target, at) => {
    if (damageTarget(target)) destroyTarget(target, at);
    else playSfx('hit');
  });
  updateTargets(dt, plane.position);

  for (const target of targets) {
    if (!target.alive || !segmentHitsTarget(plane.previousPosition, plane.position, target, PLANE_CONTACT_RADIUS)) continue;
    if (TARGET_KINDS[target.kind].onContact === 'crash') {
      crashPlane();
      return;
    }
    damageTarget(target, Infinity);
    destroyTarget(target, target.position);
  }

  if (updateRings()) {
    awardPoints(RING_POINTS);
    addTime(RING_TIME_BONUS);
    playSfx('ring');
  }
  publish({ ringDistance: Math.round(distanceToRing() / 10) * 10 });

  if (hasHitGround()) {
    crashPlane();
    return;
  }
  if (updateSession(dt)) useGameStore.getState().setPhase('timeUp');
}

// Runs the game each frame and handles run start/end. Renders nothing. Mounted before the
// visual components, so their frame callbacks see this frame's state.
export default function GameLoop() {
  const phase = useGameStore((s) => s.phase);
  const runId = useGameStore((s) => s.runId);

  // The world is populated from the start, so the menu has something to look at.
  useEffect(() => {
    const seed = courseSeed();
    useGameStore.getState().setSeed(seed);
    spawnTargets(createRng(seed));
    resetPlane(0);
    snapChaseCamera();
  }, []);

  useEffect(() => {
    if (runId === 0) return;
    const rng = createRng(useGameStore.getState().seed);
    resetPlane(CRUISE_SPEED);
    snapChaseCamera();
    clearBullets();
    clearDebris();
    spawnTargets(rng);
    startRings(rng);
    startSession();
  }, [runId]);

  useEffect(() => {
    if (phase === 'crashed' || phase === 'timeUp') useGameStore.getState().submitScore();
  }, [phase]);

  useEffect(() => {
    const restart = () => useGameStore.getState().startRun();
    const startFromMenu = () => {
      if (useGameStore.getState().phase !== 'playing') restart();
    };
    const offR = onKeyPress('r', restart);
    const offEnter = onKeyPress('enter', startFromMenu);
    return () => {
      offR();
      offEnter();
    };
  }, []);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, MAX_FRAME_SECONDS);
    if (phase === 'playing') {
      updatePlaying(dt);
    } else {
      if (phase === 'crashed') updateCrash(dt);
      updateTargets(dt, plane.position);
      updateBullets(dt, () => undefined);
    }
    updateDebris(dt);
    updateChaseCamera(camera as PerspectiveCamera, dt);
  });

  return null;
}
