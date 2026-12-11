/**
 * True on phones and tablets: the main pointer is a finger. Decides whether the touch controls
 * show and which graphics quality is the default. Touch laptops still count as desktops.
 */
export const isTouchDevice: boolean = window.matchMedia('(pointer: coarse)').matches;
