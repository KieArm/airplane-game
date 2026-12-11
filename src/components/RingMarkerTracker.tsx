import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { activeRing } from '../game/rings';
import { plane } from '../flight/planeState';
import { getRingMarkerElements } from '../ui/ringMarker';
import useGameStore from '../store/store';

/** Keep the marker this far (pixels) from the screen edge. */
const EDGE_MARGIN = 48;
/** Distance of the edge arrow from the clamped marker, pixels. */
const ARROW_OFFSET = 30;

const inCamera = new Vector3();
const projected = new Vector3();
let shownDistance = -1;

// Projects the active ring to the screen each frame and moves the HUD marker there (or to the
// screen edge, pointing towards it, when the ring is off-screen or behind the camera).
export default function RingMarkerTracker() {
  const playing = useGameStore((s) => s.phase === 'playing');

  useFrame(({ camera, size }) => {
    const marker = getRingMarkerElements();
    if (!marker) return;
    marker.root.style.display = playing ? 'block' : 'none';
    if (!playing) return;

    // The chase camera sets its matrix directly; refresh the derived matrices before projecting.
    camera.updateMatrixWorld(true);
    inCamera.copy(activeRing.centre).applyMatrix4(camera.matrixWorldInverse);
    const behind = inCamera.z > 0;
    projected.copy(activeRing.centre).project(camera);

    const halfW = size.width / 2;
    const halfH = size.height / 2;
    let x = projected.x * halfW;
    let y = -projected.y * halfH;
    if (behind) {
      // Projection flips behind the camera; use the camera-space direction instead.
      x = inCamera.x;
      y = -inCamera.y;
      if (x === 0 && y === 0) y = 1;
      x *= -1e6;
      y *= -1e6;
    }

    const limitX = halfW - EDGE_MARGIN;
    const limitY = halfH - EDGE_MARGIN;
    const onScreen = !behind && Math.abs(x) <= limitX && Math.abs(y) <= limitY;
    if (!onScreen) {
      const scale = Math.min(limitX / Math.abs(x || 1e-6), limitY / Math.abs(y || 1e-6));
      x *= scale;
      y *= scale;
    }

    marker.root.style.transform = `translate(${halfW + x}px, ${halfH + y}px)`;
    marker.arrow.style.display = onScreen ? 'none' : 'block';
    if (!onScreen) {
      const angle = Math.atan2(y, x);
      marker.arrow.style.left = `${Math.cos(angle) * ARROW_OFFSET}px`;
      marker.arrow.style.top = `${Math.sin(angle) * ARROW_OFFSET}px`;
      marker.arrow.style.transform = `translate(-50%, -50%) rotate(${angle}rad)`;
    }

    const distance = Math.round(plane.position.distanceTo(activeRing.centre) / 10) * 10;
    if (distance !== shownDistance) {
      shownDistance = distance;
      marker.label.textContent = `${distance} m`;
    }
  });

  return null;
}
