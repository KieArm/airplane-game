import { isTouchDevice } from '../input/device';

// Player settings, saved to localStorage so they survive reloads.

/** How a touch device steers: an on-screen stick, or tilting the phone. */
export type Steering = 'stick' | 'tilt';
/** Low: native resolution, no glow, a lighter island mesh and shadow map. For phones and tablets. */
export type Quality = 'high' | 'low';

export interface Settings {
  music: boolean;
  sound: boolean;
  /** Off: W / stick up pushes the nose down (flight-sim style). On: it pulls the nose up. */
  invertPitch: boolean;
  motionBlur: boolean;
  steering: Steering;
  quality: Quality;
}

const SETTINGS_KEY = 'airplane-game:settings';

export const DEFAULT_SETTINGS: Settings = {
  music: true,
  sound: true,
  invertPitch: false,
  motionBlur: true,
  // Tilt needs a permission tap, so it's opted into from Settings.
  steering: 'stick',
  quality: isTouchDevice ? 'low' : 'high',
};

export function loadSettings(): Settings {
  try {
    const stored = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    // Tilt permission doesn't survive a reload, so every visit starts on the stick.
    return { ...DEFAULT_SETTINGS, ...stored, steering: 'stick' };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
