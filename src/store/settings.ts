// Player settings, saved to localStorage so they survive reloads.

export interface Settings {
  music: boolean;
  sound: boolean;
  /** Off: W pushes the nose down (flight-sim style). On: W pulls the nose up. */
  invertPitch: boolean;
  motionBlur: boolean;
}

const SETTINGS_KEY = 'airplane-game:settings';

export const DEFAULT_SETTINGS: Settings = {
  music: true,
  sound: true,
  invertPitch: false,
  motionBlur: true,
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
