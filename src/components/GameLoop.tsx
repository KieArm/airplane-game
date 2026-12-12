import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { CRUISE_SPEED, updateFlight } from '../flight/flightModel';
import { plane, resetPlane } from '../flight/planeState';
import { hasHitGround, startCrash, updateCrash } from '../flight/crash';
import { addCameraShake, snapChaseCamera, updateChaseCamera } from '../camera/chaseCamera';
import { onKeyPress } from '../input/keyboard';
import { readControls } from '../input/controls';
import { onGamepadPress, pollGamepad } from '../input/gamepad';
import { finishGhostRun, recordGhostFrame, startGhostRun } from '../game/ghost';
import { courseSeed, createRng } from '../game/random';
import type { Target } from '../game/targets';
import { TARGET_KINDS, damageTarget, spawnTargets, targets, updateTargets } from '../game/targets';
import { clearBullets, segmentHitsTarget, updateBullets, updateGun } from '../game/bullets';
import { CLEAN_RING_RADIUS, startRings, updateRings } from '../game/rings';
import { addTime, awardPoints, startSession, updateSession } from '../game/session';
import { burst, clearDebris, updateDebris } from '../game/debris';
import { clearSparks, flashMuzzle, sparkBurst, updateSparks } from '../game/sparks';
import { clearPopups, showPopup, updatePopups } from '../game/popups';
import { playSfx } from '../audio/sfx';
import useGameStore, { publish } from '../store/store';
import { applyDevShot, devShotFiring, markDevShotFrame } from '../dev/devShot';

/** Longest frame we simulate in one step, so a tab switch doesn't teleport anything. */
const MAX_FRAME_SECONDS = 0.1;
const RING_POINTS = 100;
const RING_TIME_BONUS = 10;
/** A clean pass (near the ring's centre) scores this many times the ring's points. */
const CLEAN_RING_FACTOR = 2;
/** Extra radius around the plane's centre for touching targets (about half the wingspan). */
const PLANE_CONTACT_RADIUS = 4;
const incoming = new Vector3();

/**
 * Dev screenshots: the view is applied once the world is ready. By then the terrain heightmap
 * exists and the mount effects (which put the plane at the start) have run.
 */
let devShotPending = true;

function destroyTarget(target: Target, at: Vector3): void {
  const kind = TARGET_KINDS[target.kind];
  showPopup(`+${awardPoints(kind.points)}`, 'points', at);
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
  const controls = readControls();
  const outOfBounds = updateFlight(dt, controls);
  recordGhostFrame(dt);
  publish({ airspeed: Math.round((plane.airspeed * 3.6) / 5) * 5, outOfBounds });

  const firedFrom = updateGun(dt, controls.fire);
  if (firedFrom >= 0) {
    flashMuzzle(firedFrom);
    playSfx('shot');
  }
  updateBullets(dt, (target, at, velocity) => {
    sparkBurst(at, incoming.copy(velocity).normalize());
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

  const offCentre = updateRings();
  if (offCentre !== null) {
    const clean = offCentre < CLEAN_RING_RADIUS;
    const points = awardPoints(clean ? RING_POINTS * CLEAN_RING_FACTOR : RING_POINTS);
    addTime(RING_TIME_BONUS);
    showPopup(clean ? `CLEAN! +${points}` : `+${points}`, clean ? 'clean' : 'points', plane.position);
    showPopup(`+${RING_TIME_BONUS}s`, 'time', plane.position, 1);
    burst(plane.position, clean ? '#86ff8f' : '#ffd04d', clean ? 45 : 30, 25, 0.6);
    playSfx(clean ? 'cleanRing' : 'ring');
  }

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
    const { seed } = useGameStore.getState();
    const rng = createRng(seed);
    resetPlane(CRUISE_SPEED);
    snapChaseCamera();
    clearBullets();
    clearDebris();
    clearSparks();
    clearPopups();
    spawnTargets(rng);
    startRings(rng);
    startSession();
    startGhostRun(seed);
  }, [runId]);

  useEffect(() => {
    if (phase === 'crashed' || phase === 'timeUp') {
      const { submitScore, seed, score } = useGameStore.getState();
      submitScore();
      finishGhostRun(seed, score);
    }
    if (phase === 'menu') {
      resetPlane(0);
      snapChaseCamera();
      clearBullets();
      clearDebris();
    }
  }, [phase]);

  useEffect(() => {
    const restart = () => useGameStore.getState().startRun();
    // Enter: resume when paused, start when on a menu or results screen.
    const startFromMenu = () => {
      const { phase: current, togglePause: resume } = useGameStore.getState();
      if (current === 'paused') resume();
      else if (current !== 'playing') restart();
    };
    const togglePause = () => useGameStore.getState().togglePause();
    const pauseWhenHidden = () => {
      if (useGameStore.getState().phase === 'playing') togglePause();
    };
    // Gamepad Start does both jobs: pause or resume in a run, start from a menu.
    const startOrPause = () => {
      if (useGameStore.getState().phase === 'playing') togglePause();
      else startFromMenu();
    };
    const unsubscribe = [
      onKeyPress('r', restart),
      onKeyPress('enter', startFromMenu),
      onKeyPress('escape', togglePause),
      onKeyPress('p', togglePause),
      onGamepadPress('start', startOrPause),
      onGamepadPress('back', restart),
    ];
    window.addEventListener('blur', pauseWhenHidden);
    return () => {
      unsubscribe.forEach((off) => off());
      window.removeEventListener('blur', pauseWhenHidden);
    };
  }, []);

  useFrame(({ camera }, delta) => {
    if (devShotPending && useGameStore.getState().worldReady) {
      devShotPending = false;
      if (applyDevShot()) snapChaseCamera();
    }
    if (!devShotPending) markDevShotFrame();
    // Before the pause check, so Start can resume a paused run.
    pollGamepad();
    const dt = Math.min(delta, MAX_FRAME_SECONDS);
    if (phase === 'paused') return;
    if (phase === 'playing') {
      updatePlaying(dt);
    } else {
      if (phase === 'crashed') updateCrash(dt);
      updateTargets(dt, plane.position);
      const devFired = devShotFiring() ? updateGun(dt, true) : -1;
      if (devFired >= 0) flashMuzzle(devFired);
      updateBullets(dt, () => undefined);
    }
    updateDebris(dt);
    updateSparks(dt);
    updatePopups(dt);
    updateChaseCamera(camera as PerspectiveCamera, dt);
  });

  return null;
}
