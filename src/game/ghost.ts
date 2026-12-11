import { Vector3 } from 'three';
import { plane } from '../flight/planeState';

// Ghost replay: the plane's path is recorded every run, and the best run on a course is saved, so
// later runs on that course can fly against it. One course's ghost is kept (the latest one with a
// best), which keeps storage small: a three-minute run is about 100 KB.

const GHOST_KEY = 'airplane-game:ghost';
/** Seconds between recorded poses. Playback interpolates between them. */
const SAMPLE_INTERVAL = 0.1;
/** Numbers per sample: position, forward, up. */
const STRIDE = 9;

interface SavedGhost {
  seed: string;
  score: number;
  /** Flat list of samples, STRIDE numbers each, SAMPLE_INTERVAL seconds apart. */
  samples: number[];
}

let recording: number[] = [];
let sinceSample = 0;
/** Seconds since the run started (counts only while flying, so pauses don't desync the ghost). */
let runTime = 0;
let ghost: SavedGhost | null = null;

function round(value: number, places: number): number {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

function loadGhost(seed: string): SavedGhost | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(GHOST_KEY) ?? 'null') as SavedGhost | null;
    return saved && saved.seed === seed && saved.samples.length >= STRIDE * 2 ? saved : null;
  } catch {
    return null;
  }
}

function sample(): void {
  const { position: p, forward: f, up: u } = plane;
  recording.push(round(p.x, 1), round(p.y, 1), round(p.z, 1), round(f.x, 3), round(f.y, 3), round(f.z, 3), round(u.x, 3), round(u.y, 3), round(u.z, 3));
}

/** Starts recording a new run and loads the course's best ghost (if there is one) to fly against. */
export function startGhostRun(seed: string): void {
  recording = [];
  sinceSample = 0;
  runTime = 0;
  ghost = loadGhost(seed);
  sample();
}

/** Call every frame while flying. */
export function recordGhostFrame(dt: number): void {
  runTime += dt;
  sinceSample += dt;
  if (sinceSample >= SAMPLE_INTERVAL) {
    sinceSample -= SAMPLE_INTERVAL;
    sample();
  }
}

/** At the end of a run: saves it as the course's ghost if it beat the saved one. */
export function finishGhostRun(seed: string, score: number): void {
  if (recording.length < STRIDE * 2) return;
  const saved = loadGhost(seed);
  if (saved && saved.score >= score) return;
  const best: SavedGhost = { seed, score, samples: recording };
  try {
    window.localStorage.setItem(GHOST_KEY, JSON.stringify(best));
  } catch {
    // Storage full or blocked: the ghost is a nicety, so the run just isn't kept.
  }
}

export interface GhostPose {
  position: Vector3;
  forward: Vector3;
  up: Vector3;
}

/**
 * Writes where the ghost is at the current run time into `out`. Returns false when there's no
 * ghost, or its run has already ended.
 */
export function ghostPose(out: GhostPose): boolean {
  if (!ghost) return false;
  const count = ghost.samples.length / STRIDE;
  const at = runTime / SAMPLE_INTERVAL;
  if (at >= count - 1) return false;
  const i = Math.floor(at);
  const t = at - i;
  const s = ghost.samples;
  const a = i * STRIDE;
  const b = a + STRIDE;
  const mix = (k: number) => s[a + k] + (s[b + k] - s[a + k]) * t;
  out.position.set(mix(0), mix(1), mix(2));
  out.forward.set(mix(3), mix(4), mix(5)).normalize();
  out.up.set(mix(6), mix(7), mix(8)).normalize();
  return true;
}
