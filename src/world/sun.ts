import { Color, Vector3 } from 'three';

/** Direction towards the sun: low in the sky (about 18 degrees), for long arctic shadows. */
export const SUN_DIRECTION = new Vector3(-0.55, 0.31, 0.78).normalize();
export const SUN_COLOR = new Color('#ffe9cf');
/** Sky colour straight up. */
export const ZENITH_COLOR = new Color('#2f6fb8');
/** Sky colour at the horizon; the distance haze uses the same colour so sea and sky meet cleanly. */
export const HORIZON_COLOR = new Color('#a9c4dc');
export const HAZE_COLOR = HORIZON_COLOR;
