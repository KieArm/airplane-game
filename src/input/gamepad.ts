// Game controllers, through the browser's Gamepad API with the "standard" button layout (Xbox
// names; PlayStation pads map to the same positions). Browsers don't send gamepad events for
// sticks and buttons, so `pollGamepad` reads the first connected pad once a frame.

/** Stick travel ignored around the centre: worn sticks never rest exactly at zero. */
const DEAD_ZONE = 0.15;
/** How far a trigger must be pulled to count as held. */
const TRIGGER_THRESHOLD = 0.3;
/** How far the left stick must be pushed to count as a menu up / down / left / right press. */
const MENU_STICK_THRESHOLD = 0.6;

// Standard-mapping indices.
const BUTTON = { a: 0, b: 1, lt: 6, rt: 7, back: 8, start: 9, up: 12, down: 13, left: 14, right: 15 } as const;
const AXIS = { leftX: 0, leftY: 1, rightX: 2 } as const;

/** Buttons with press handlers. up / down / left / right are the D-pad or the left stick. */
export type GamepadButton = 'start' | 'back' | 'a' | 'b' | 'up' | 'down' | 'left' | 'right';
const PRESS_BUTTONS: GamepadButton[] = ['start', 'back', 'a', 'b', 'up', 'down', 'left', 'right'];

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
const wasPressed = Object.fromEntries(PRESS_BUTTONS.map((name) => [name, false])) as Record<GamepadButton, boolean>;
const pressHandlers = Object.fromEntries(PRESS_BUTTONS.map((name) => [name, new Set()])) as Record<GamepadButton, Set<() => void>>;

function stick(value: number | undefined): number {
  if (value === undefined || Math.abs(value) < DEAD_ZONE) return 0;
  // Rescaled so input starts from 0 at the dead zone's edge rather than jumping.
  return (Math.sign(value) * (Math.abs(value) - DEAD_ZONE)) / (1 - DEAD_ZONE);
}

function held(pad: Gamepad, index: number): boolean {
  const button = pad.buttons[index];
  return !!button && (button.pressed || button.value > TRIGGER_THRESHOLD);
}

/** Whether a button counts as down, with the left stick standing in for the D-pad. */
function pressed(pad: Gamepad, name: GamepadButton): boolean {
  const x = pad.axes[AXIS.leftX] ?? 0;
  const y = pad.axes[AXIS.leftY] ?? 0;
  if (name === 'up') return held(pad, BUTTON.up) || y < -MENU_STICK_THRESHOLD;
  if (name === 'down') return held(pad, BUTTON.down) || y > MENU_STICK_THRESHOLD;
  if (name === 'left') return held(pad, BUTTON.left) || x < -MENU_STICK_THRESHOLD;
  if (name === 'right') return held(pad, BUTTON.right) || x > MENU_STICK_THRESHOLD;
  return held(pad, BUTTON[name]);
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
    fire: held(pad, BUTTON.a),
    turbo: held(pad, BUTTON.rt),
    brake: held(pad, BUTTON.lt),
  };
  for (const name of PRESS_BUTTONS) {
    const down = pressed(pad, name);
    if (down && !wasPressed[name]) pressHandlers[name].forEach((handler) => handler());
    wasPressed[name] = down;
  }
}

/** Which names to show for the buttons: PlayStation pads say L2, Cross...; everything else gets Xbox's. */
export type PadFamily = 'playstation' | 'xbox';

/** Sony's USB vendor id, which browsers put in the pad's id, or a name that gives it away. */
const PLAYSTATION_ID = /054c|dualsense|dualshock|playstation/i;

/** The connected controller's family, or null when none is connected. */
export function connectedPadFamily(): PadFamily | null {
  const pad = firstPad();
  if (!pad) return null;
  return PLAYSTATION_ID.test(pad.id) ? 'playstation' : 'xbox';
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
