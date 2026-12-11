import { DataTexture, RepeatWrapping, RGBAFormat, LinearMipmapLinearFilter, LinearFilter } from 'three';

interface Wave {
  /** Integer frequencies, so the pattern tiles seamlessly. */
  fx: number;
  fy: number;
  amplitude: number;
  phase: number;
}

const WAVES: Wave[] = [
  { fx: 1, fy: 2, amplitude: 1, phase: 0.3 },
  { fx: 3, fy: -1, amplitude: 0.6, phase: 1.7 },
  { fx: -2, fy: 5, amplitude: 0.35, phase: 4.1 },
  { fx: 7, fy: 4, amplitude: 0.2, phase: 2.2 },
  { fx: -9, fy: 11, amplitude: 0.12, phase: 5.3 },
  { fx: 15, fy: -6, amplitude: 0.08, phase: 0.9 },
];

/**
 * A tileable normal map for the sea, built from a sum of sine waves. Generated at runtime, so
 * there's no texture to download or license.
 */
export function createWaterNormalTexture(size = 256, strength = 0.06): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      let dx = 0;
      let dy = 0;
      for (const w of WAVES) {
        const angle = 2 * Math.PI * (w.fx * u + w.fy * v) + w.phase;
        const slope = w.amplitude * Math.cos(angle) * 2 * Math.PI;
        dx += slope * w.fx;
        dy += slope * w.fy;
      }
      const nx = -dx * strength;
      const ny = -dy * strength;
      const length = Math.hypot(nx, ny, 1);
      const i = (y * size + x) * 4;
      data[i] = ((nx / length) * 0.5 + 0.5) * 255;
      data[i + 1] = ((ny / length) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }

  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
