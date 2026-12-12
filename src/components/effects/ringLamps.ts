import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

// The lamps on the rings: an emissive map for the ring's torus. Its u runs around the ring and v
// around the tube, so lamps drawn at v = 0.25 and 0.75 sit on the ring's front and back faces.
// One tile holds three lamps fading off like a comet's tail; scrolling the texture's offset makes
// them chase around the ring.

/** Lamps around the whole ring (a multiple of LAMPS_PER_TILE). */
export const RING_LAMPS = 36;
const LAMPS_PER_TILE = 3;
const LAMP_PIXELS = 64;
/** Brightness of the tile's lamps, head first. */
const TAIL = [1, 0.4, 0.12];

export function createRingLampTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = LAMP_PIXELS * LAMPS_PER_TILE;
  canvas.height = LAMP_PIXELS;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas unavailable');
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let lamp = 0; lamp < LAMPS_PER_TILE; lamp++) {
    const x = (lamp + 0.5) * LAMP_PIXELS;
    for (const y of [0.25 * LAMP_PIXELS, 0.75 * LAMP_PIXELS]) {
      const glow = context.createRadialGradient(x, y, 0, x, y, LAMP_PIXELS * 0.32);
      const level = Math.round(255 * TAIL[lamp]);
      glow.addColorStop(0, `rgb(${level}, ${level}, ${level})`);
      glow.addColorStop(0.55, `rgb(${level}, ${level}, ${level})`);
      glow.addColorStop(1, '#000');
      context.fillStyle = glow;
      context.fillRect(x - LAMP_PIXELS / 2, y - LAMP_PIXELS / 2, LAMP_PIXELS, LAMP_PIXELS);
    }
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(RING_LAMPS / LAMPS_PER_TILE, 1);
  return texture;
}
