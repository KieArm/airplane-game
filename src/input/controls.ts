import { isKeyDown } from './keyboard';
import { touchInput } from './touch';
import { readGamepad } from './gamepad';

// Every input source (keyboard, touch stick and buttons, gamepad) merged into one set of controls,
// so the flight model and guns don't care where they came from.

export interface Controls {
  /** -1..1, + = roll right. */
  roll: number;
  /** -1..1, + = nose down (W, stick pushed up), before the invert setting. */
  pitch: number;
  /** -1..1, + = yaw left (Q). Keyboard and gamepad; on touch, banking turns the plane. */
  yaw: number;
  fire: boolean;
  turbo: boolean;
  brake: boolean;
}

function axis(positive: string, negative: string): number {
  return (isKeyDown(positive) ? 1 : 0) - (isKeyDown(negative) ? 1 : 0);
}

function clampUnit(value: number): number {
  return Math.min(Math.max(value, -1), 1);
}

export function readControls(): Controls {
  const pad = readGamepad();
  return {
    roll: clampUnit(axis('d', 'a') + touchInput.stickX + pad.roll),
    pitch: clampUnit(axis('w', 's') + touchInput.stickY + pad.pitch),
    yaw: clampUnit(axis('q', 'e') + pad.yaw),
    fire: isKeyDown(' ') || touchInput.fire || pad.fire,
    turbo: isKeyDown('shift') || touchInput.turbo || pad.turbo,
    brake: isKeyDown('x') || touchInput.brake || pad.brake,
  };
}
