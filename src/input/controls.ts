import { isKeyDown } from './keyboard';
import { touchInput } from './touch';
import { readTilt } from './tilt';
import useGameStore from '../store/store';

// Every input source (keyboard, touch stick and buttons, tilt) merged into one set of controls,
// so the flight model and guns don't care where they came from.

export interface Controls {
  /** -1..1, + = roll right. */
  roll: number;
  /** -1..1, + = nose down (W, stick pushed up, phone tipped away), before the invert setting. */
  pitch: number;
  /** -1..1, + = yaw left (Q). Keyboard only: on touch, banking turns the plane. */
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
  const tilt = useGameStore.getState().settings.steering === 'tilt' ? readTilt() : { roll: 0, pitch: 0 };
  return {
    roll: clampUnit(axis('d', 'a') + touchInput.stickX + tilt.roll),
    pitch: clampUnit(axis('w', 's') + touchInput.stickY + tilt.pitch),
    yaw: axis('q', 'e'),
    fire: isKeyDown(' ') || touchInput.fire,
    turbo: isKeyDown('shift') || touchInput.turbo,
    brake: isKeyDown('x') || touchInput.brake,
  };
}
