// The HUD's ring marker is a DOM element moved every frame from inside the canvas loop.
// Writing its style directly (instead of through React state) keeps that free of re-renders.

export interface RingMarkerElements {
  root: HTMLElement;
  arrow: HTMLElement;
  label: HTMLElement;
}

let elements: RingMarkerElements | null = null;

export function setRingMarkerElements(value: RingMarkerElements | null): void {
  elements = value;
}

export function getRingMarkerElements(): RingMarkerElements | null {
  return elements;
}
