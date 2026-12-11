import { DataTexture, LinearMipmapLinearFilter, LinearFilter, RepeatWrapping, RGBAFormat } from 'three';

/**
 * A seamlessly tiling noise texture from periodic gradient noise (several octaves): RGB is the
 * surface normal, A the height (0..1). The sea samples its normals at several scales and drift
 * directions; the terrain uses it for snow and rock variation and small bumps, which is far
 * cheaper to compile and draw than computing noise per pixel. Generated at runtime.
 */

/** Standard deviation of the height channel (0..1). */
const HEIGHT_SPREAD = 0.14;

function createGradients(period: number, seed: number): Float32Array {
  const gradients = new Float32Array(period * period * 2);
  let s = seed;
  const random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < period * period; i++) {
    const angle = random() * Math.PI * 2;
    gradients[i * 2] = Math.cos(angle);
    gradients[i * 2 + 1] = Math.sin(angle);
  }
  return gradients;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Perlin-style gradient noise that wraps every `period` cells. */
function periodicNoise(x: number, y: number, period: number, gradients: Float32Array): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const corner = (cx: number, cy: number, dx: number, dy: number): number => {
    const i = (((cy % period) + period) % period) * period + (((cx % period) + period) % period);
    return gradients[i * 2] * dx + gradients[i * 2 + 1] * dy;
  };
  const u = fade(fx);
  const v = fade(fy);
  const a = corner(x0, y0, fx, fy) + (corner(x0 + 1, y0, fx - 1, fy) - corner(x0, y0, fx, fy)) * u;
  const b = corner(x0, y0 + 1, fx, fy - 1) + (corner(x0 + 1, y0 + 1, fx - 1, fy - 1) - corner(x0, y0 + 1, fx, fy - 1)) * u;
  return a + (b - a) * v;
}

export function createNoiseTexture(size: number, strength: number): DataTexture {
  const octaves = [
    { period: 4, amplitude: 1 },
    { period: 8, amplitude: 0.55 },
    { period: 16, amplitude: 0.3 },
    { period: 32, amplitude: 0.17 },
    { period: 64, amplitude: 0.09 },
  ].map((octave, i) => ({ ...octave, gradients: createGradients(octave.period, 1234 + i * 77) }));

  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0;
      for (const { period, amplitude, gradients } of octaves) {
        h += periodicNoise((x / size) * period, (y / size) * period, period, gradients) * amplitude;
      }
      heights[y * size + x] = h;
    }
  }

  // Height channel: centred on 0.5, with the spread of the per-pixel noise it replaces.
  let mean = 0;
  for (const h of heights) mean += h;
  mean /= heights.length;
  let variance = 0;
  for (const h of heights) variance += (h - mean) ** 2;
  const spread = HEIGHT_SPREAD / Math.sqrt(variance / heights.length);

  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const length = Math.hypot(dx, dy, 1);
      const k = (y * size + x) * 4;
      data[k] = (-dx / length * 0.5 + 0.5) * 255;
      data[k + 1] = (-dy / length * 0.5 + 0.5) * 255;
      data[k + 2] = (1 / length * 0.5 + 0.5) * 255;
      data[k + 3] = Math.min(Math.max(0.5 + (heights[y * size + x] - mean) * spread, 0), 1) * 255;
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
