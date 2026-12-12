import { isTouchDevice } from '../input/device';

// Player settings, saved to localStorage so they survive reloads.

/** Low: native resolution, no glow, a lighter island mesh and shadow map. For phones and tablets. */
export type Quality = 'high' | 'low';

export interface Settings {
  music: boolean;
  sound: boolean;
  /** Off: W / stick up pushes the nose down (flight-sim style). On: it pulls the nose up. */
  invertPitch: boolean;
  motionBlur: boolean;
  /** Show a see-through plane flying your best run on this course. */
  ghost: boolean;
  /** Frames per second, top right. */
  showFps: boolean;
  /** The keyboard controls in the bottom-left corner while flying (always shown on the menus). */
  controlsInFlight: boolean;
  quality: Quality;
}

const SETTINGS_KEY = 'airplane-game:settings';

export const DEFAULT_SETTINGS: Settings = {
  music: true,
  sound: true,
  invertPitch: false,
  motionBlur: true,
  ghost: true,
  showFps: true,
  controlsInFlight: false,
  quality: isTouchDevice ? 'low' : 'high',
};

export function loadSettings(): Settings {
  try {
    const stored = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...stored };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
