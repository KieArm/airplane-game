import { Vector3 } from 'three';

/** Direction towards the sun: low in the sky (about 18 degrees), for long arctic shadows. */
export const SUN_DIRECTION = new Vector3(-0.55, 0.31, 0.78).normalize();
export const SUN_COLOR = '#fff1dc';
/** Distance haze colour; close to the sky's colour near the horizon. */
export const HAZE_COLOR = '#c4d3e3';
