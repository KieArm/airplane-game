import { plane } from '../flight/planeState';
import { groundHeight } from '../world/ground';

// Dev-only: `?shot=<view>` hides the HTML overlay and parks the plane at a fixed viewpoint, so
// headless screenshots of the environment are repeatable. Does nothing in production builds.

interface ShotView {
  x: number;
  z: number;
  /** Height above the ground (or sea) under the plane, metres. */
  height: number;
  /** Compass heading in degrees: 0 flies towards +Z. */
  heading: number;
  /** Nose up (+) or down (-) in degrees. */
  pitch: number;
}

const VIEWS: Record<string, ShotView> = {
  start: { x: 0, z: -1900, height: 300, heading: 0, pitch: 0 },
  island: { x: -1500, z: -1500, height: 380, heading: 45, pitch: -8 },
  low: { x: 500, z: -700, height: 50, heading: -30, pitch: 0 },
  coast: { x: 1900, z: 300, height: 70, heading: -100, pitch: -3 },
  bergs: { x: 2300, z: -1500, height: 60, heading: 10, pitch: -4 },
  high: { x: -600, z: -2200, height: 1400, heading: 200, pitch: -12 },
  edge: { x: 300, z: -2500, height: 120, heading: 180, pitch: -2 },
  seaclose: { x: -2000, z: 800, height: 25, heading: 120, pitch: -10 },
  sun: { x: 900, z: -900, height: 250, heading: -35, pitch: 8 },
};

export function devShotName(): string | null {
  if (!import.meta.env.DEV) return null;
  return new URLSearchParams(window.location.search).get('shot');
}

/** Moves the plane to the requested view. Returns true if a view was applied. */
export function applyDevShot(): boolean {
  const name = devShotName();
  const view = name ? VIEWS[name] : undefined;
  if (!view) return false;

  const heading = (view.heading * Math.PI) / 180;
  const pitch = (view.pitch * Math.PI) / 180;
  plane.forward.set(Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), Math.cos(heading) * Math.cos(pitch));
  plane.up.set(0, 1, 0);
  plane.left.crossVectors(plane.up, plane.forward).normalize();
  plane.up.crossVectors(plane.forward, plane.left).normalize();
  plane.position.set(view.x, groundHeight(view.x, view.z) + view.height, view.z);
  plane.previousPosition.copy(plane.position);
  return true;
}


/** Frames to render after the view is placed before a screenshot is taken (lets shadows/env settle). */
const SETTLE_FRAMES = 30;
let framesRendered = 0;

/** Counts frames; after a short settle, sets `window.__shotReady` for the screenshot script. */
export function markDevShotFrame(): void {
  if (!devShotName()) return;
  framesRendered++;
  if (framesRendered === SETTLE_FRAMES) (window as unknown as { __shotReady: boolean }).__shotReady = true;
}

/** Dev screenshots: `&fire=1` holds the trigger while parked, to check tracers and muzzle flashes. */
export function devShotFiring(): boolean {
  return devShotName() !== null && new URLSearchParams(window.location.search).get('fire') === '1';
}
