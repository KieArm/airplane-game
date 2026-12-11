// Tilt steering from the phone's motion sensor. Uses the direction of gravity, turned into the
// screen's frame, so it works in either landscape or portrait. Angles are measured from a neutral
// pose taken when a run starts or resumes ("hold it how you like, then tilt from there").
//
// Both angles come from atan2 of two gravity components, so a sensor that reports gravity with the
// opposite sign (older iOS) shifts the neutral and the reading equally, and the difference holds.

/** Tilt past this many radians from neutral before the plane responds. */
const DEAD_ZONE = 0.05;
/** Tilt that gives full control, radians (about 25 degrees). */
const FULL_TILT = 0.44;

interface Gravity {
  x: number;
  y: number;
  z: number;
}

/** iOS 13+ asks before sharing motion data; the method isn't in TypeScript's DOM types. */
interface MotionPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

let gravity: Gravity | null = null;
let neutralRoll = 0;
let neutralPitch = 0;
let listening = false;

function screenAngle(): number {
  // 90 = turned anticlockwise into landscape. Older iOS only has the deprecated window.orientation.
  const degrees = window.screen.orientation?.angle ?? Number(window.orientation ?? 0);
  return (degrees * Math.PI) / 180;
}

/** Gravity in the screen's frame: x right, y up the screen, z out of it. */
function screenGravity(): Gravity | null {
  if (!gravity) return null;
  const angle = screenAngle();
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: gravity.x * cos - gravity.y * sin, y: gravity.x * sin + gravity.y * cos, z: gravity.z };
}

/** Steering-wheel turn (around the screen's normal) and forward tilt (around its x axis). */
function angles(g: Gravity): { roll: number; pitch: number } {
  // The sensor reports the push against gravity (up). Turning the phone clockwise swings that
  // vector anticlockwise across the screen (roll grows); tipping the top away tilts it out of the
  // screen, +z (negated, so pitch grows).
  return { roll: Math.atan2(g.x, -g.y), pitch: Math.atan2(-g.z, -g.y) };
}

function wrap(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function toControl(angle: number): number {
  const magnitude = Math.max(Math.abs(angle) - DEAD_ZONE, 0) / (FULL_TILT - DEAD_ZONE);
  return Math.sign(angle) * Math.min(magnitude, 1);
}

function onMotion(event: DeviceMotionEvent): void {
  const reading = event.accelerationIncludingGravity;
  if (reading?.x == null || reading.y == null || reading.z == null) return;
  gravity = { x: reading.x, y: reading.y, z: reading.z };
}

/**
 * Starts listening to the motion sensor. Must run from a tap (iOS asks for permission then).
 * Resolves false if the browser has no sensor access (denied, or not served over HTTPS).
 */
export async function enableTilt(): Promise<boolean> {
  if (typeof DeviceMotionEvent === 'undefined' || !window.isSecureContext) return false;
  const permission = DeviceMotionEvent as unknown as MotionPermission;
  if (permission.requestPermission && (await permission.requestPermission()) !== 'granted') return false;
  if (!listening) window.addEventListener('devicemotion', onMotion);
  listening = true;
  return true;
}

export function disableTilt(): void {
  window.removeEventListener('devicemotion', onMotion);
  listening = false;
  gravity = null;
}

/** Takes the current pose as neutral. */
export function recentreTilt(): void {
  const g = screenGravity();
  if (!g) return;
  ({ roll: neutralRoll, pitch: neutralPitch } = angles(g));
}

/** Roll (+ = right) and pitch (+ = nose down, top edge tipped away) from -1 to 1. */
export function readTilt(): { roll: number; pitch: number } {
  const g = screenGravity();
  if (!g) return { roll: 0, pitch: 0 };
  const { roll, pitch } = angles(g);
  return { roll: toControl(wrap(roll - neutralRoll)), pitch: toControl(wrap(pitch - neutralPitch)) };
}
