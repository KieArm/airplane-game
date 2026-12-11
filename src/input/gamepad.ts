// Game controllers, through the browser's Gamepad API with the "standard" button layout (Xbox
// names; PlayStation pads map to the same positions). Browsers don't send gamepad events for
// sticks and buttons, so `pollGamepad` reads the first connected pad once a frame.

/** Stick travel ignored around the centre: worn sticks never rest exactly at zero. */
const DEAD_ZONE = 0.15;
/** How far a trigger must be pulled to count as held. */
const TRIGGER_THRESHOLD = 0.3;

// Standard-mapping indices.
const BUTTON = { a: 0, back: 8, start: 9, rb: 5, lt: 6, rt: 7 } as const;
const AXIS = { leftX: 0, leftY: 1, rightX: 2 } as const;

export type GamepadButton = 'start' | 'back';

export interface GamepadInput {
  /** -1..1, + = right. */
  roll: number;
  /** -1..1, + = nose down (stick pushed up, like a real stick). */
  pitch: number;
  /** -1..1, + = yaw left, matching Q. */
  yaw: number;
  fire: boolean;
  turbo: boolean;
  brake: boolean;
}

const NO_INPUT: GamepadInput = { roll: 0, pitch: 0, yaw: 0, fire: false, turbo: false, brake: false };

let current: GamepadInput = NO_INPUT;
const wasPressed: Record<GamepadButton, boolean> = { start: false, back: false };
const pressHandlers: Record<GamepadButton, Set<() => void>> = { start: new Set(), back: new Set() };

function stick(value: number | undefined): number {
  if (value === undefined || Math.abs(value) < DEAD_ZONE) return 0;
  // Rescaled so input starts from 0 at the dead zone's edge rather than jumping.
  return (Math.sign(value) * (Math.abs(value) - DEAD_ZONE)) / (1 - DEAD_ZONE);
}

function held(pad: Gamepad, index: number): boolean {
  const button = pad.buttons[index];
  return !!button && (button.pressed || button.value > TRIGGER_THRESHOLD);
}

function firstPad(): Gamepad | null {
  if (!navigator.getGamepads) return null;
  for (const pad of navigator.getGamepads()) if (pad?.connected && pad.mapping === 'standard') return pad;
  return null;
}

/** Reads the controller and fires press handlers. Call once a frame, paused or not. */
export function pollGamepad(): void {
  const pad = firstPad();
  if (!pad) {
    current = NO_INPUT;
    return;
  }
  current = {
    roll: stick(pad.axes[AXIS.leftX]),
    pitch: -stick(pad.axes[AXIS.leftY]),
    yaw: -stick(pad.axes[AXIS.rightX]),
    fire: held(pad, BUTTON.a) || held(pad, BUTTON.rb),
    turbo: held(pad, BUTTON.rt),
    brake: held(pad, BUTTON.lt),
  };
  for (const name of ['start', 'back'] as const) {
    const pressed = held(pad, BUTTON[name]);
    if (pressed && !wasPressed[name]) pressHandlers[name].forEach((handler) => handler());
    wasPressed[name] = pressed;
  }
}

/** The controller's state as of the last poll. */
export function readGamepad(): GamepadInput {
  return current;
}

/** Calls `handler` each time `button` goes down. Returns an unsubscribe function. */
export function onGamepadPress(button: GamepadButton, handler: () => void): () => void {
  pressHandlers[button].add(handler);
  return () => pressHandlers[button].delete(handler);
}
