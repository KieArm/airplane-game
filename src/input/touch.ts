// What the on-screen touch controls are doing right now. Written by the touch HUD, read by
// `controls` every frame (a plain module, like the keyboard, so input never re-renders React).

export interface TouchInput {
  /** Stick position, -1..1: x right, y up (up = nose down, like pushing a real stick). */
  stickX: number;
  stickY: number;
  fire: boolean;
  turbo: boolean;
  brake: boolean;
}

export const touchInput: TouchInput = { stickX: 0, stickY: 0, fire: false, turbo: false, brake: false };

/** Lets go of everything, e.g. when a run ends or the page loses focus mid-touch. */
export function releaseTouch(): void {
  touchInput.stickX = 0;
  touchInput.stickY = 0;
  touchInput.fire = false;
  touchInput.turbo = false;
  touchInput.brake = false;
}
