import { Vector3 } from 'three';
import { plane } from '../flight/planeState';

// Score pop-ups: short labels ("+150", "+15s", "CLEAN!") that float up from where something was
// scored. A fixed pool: a new pop-up takes a free slot, or the oldest one if all are busy.
// Something scored right at the plane (a ring, a balloon flown into) would be left behind the
// chase camera within half a second, so those pop-ups ride along a little ahead of the plane.

export type PopupKind = 'points' | 'time' | 'clean';

/** Seconds a pop-up stays on screen. */
export const POPUP_LIFETIME = 1.2;
const POOL_SIZE = 8;
/** Pop-ups starting closer than this to the plane follow it, metres. */
const FOLLOW_DISTANCE = 60;
/** How far ahead of the plane a following pop-up sits, metres. */
const FOLLOW_AHEAD = 40;

export interface Popup {
  active: boolean;
  /** Changes whenever the slot is reused, so the view knows to redraw its label. */
  id: number;
  text: string;
  kind: PopupKind;
  position: Vector3;
  /** Stacks pop-ups shown at the same spot: 0 is the top line, 1 the one below it. */
  row: number;
  /** Rides along ahead of the plane rather than staying where it was scored. */
  follow: boolean;
  age: number;
}

export const popups: Popup[] = Array.from({ length: POOL_SIZE }, () => ({
  active: false,
  id: 0,
  text: '',
  kind: 'points' as PopupKind,
  position: new Vector3(),
  row: 0,
  follow: false,
  age: 0,
}));

let nextId = 1;

export function showPopup(text: string, kind: PopupKind, at: Vector3, row = 0): void {
  const slot = popups.find((popup) => !popup.active) ?? popups.reduce((oldest, popup) => (popup.age > oldest.age ? popup : oldest));
  slot.active = true;
  slot.id = nextId++;
  slot.text = text;
  slot.kind = kind;
  slot.follow = at.distanceTo(plane.position) < FOLLOW_DISTANCE;
  slot.position.copy(at);
  slot.row = row;
  slot.age = 0;
  if (slot.follow) placeAhead(slot);
}

function placeAhead(popup: Popup): void {
  popup.position.copy(plane.position).addScaledVector(plane.forward, FOLLOW_AHEAD);
}

export function updatePopups(dt: number): void {
  for (const popup of popups) {
    if (!popup.active) continue;
    popup.age += dt;
    if (popup.age >= POPUP_LIFETIME) popup.active = false;
    else if (popup.follow) placeAhead(popup);
  }
}

export function clearPopups(): void {
  for (const popup of popups) popup.active = false;
}
