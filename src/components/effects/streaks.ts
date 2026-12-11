import { AdditiveBlending, Color, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, ShaderMaterial } from 'three';
import type { Vector3 } from 'three';

// A shared look for tracers, muzzle flashes and sparks: an instanced, camera-facing ribbon
// between two points with a white-hot core, a coloured glow and a fading tail. Additive and
// brighter than 1.0, so the bloom pass makes it glow. No textures.

const VERTEX = /* glsl */ `
attribute vec3 streakStart;
attribute vec3 streakEnd;
attribute float streakWidth;
attribute float streakAlpha;
varying vec2 vUv;
varying float vAlpha;

void main() {
  vUv = vec2(0.0);
  vAlpha = 0.0;
  // Hidden streaks: put them outside the clip volume before any maths that could divide by zero.
  if (streakWidth <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  // position.x: -0.5..0.5 across the ribbon; position.y: 0 (tail) .. 1 (head).
  vec3 worldPosition = mix(streakStart, streakEnd, position.y);
  vec3 axis = streakEnd - streakStart;
  vec3 side = cross(axis, cameraPosition - worldPosition);
  // Clamped, so a zero-length streak gives a zero side vector instead of 0/0 = NaN.
  side *= inversesqrt(max(dot(side, side), 1e-12));
  worldPosition += side * position.x * streakWidth;
  vUv = vec2(position.x + 0.5, position.y);
  vAlpha = streakAlpha;
  gl_Position = projectionMatrix * viewMatrix * vec4(worldPosition, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 coreColor;
uniform vec3 glowColor;
uniform float intensity;
varying vec2 vUv;
varying float vAlpha;

void main() {
  // Clamped: interpolation can land a hair below zero at the edges, and pow() of a negative
  // number is NaN, which the bloom blur would then smear across the whole frame.
  float across = clamp(1.0 - abs(vUv.x * 2.0 - 1.0), 0.0, 1.0);
  float core = pow(across, 4.0);
  float glow = pow(across, 1.5);
  float along = pow(clamp(vUv.y, 0.0, 1.0), 1.6);
  vec3 color = (glowColor * glow * 1.4 + coreColor * core) * along * vAlpha * intensity;
  gl_FragColor = vec4(color, 1.0);
}
`;

export interface StreakBuffers {
  geometry: InstancedBufferGeometry;
  start: InstancedBufferAttribute;
  end: InstancedBufferAttribute;
  width: InstancedBufferAttribute;
  alpha: InstancedBufferAttribute;
}

export function createStreakGeometry(count: number): StreakBuffers {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const start = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
  const end = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
  const width = new InstancedBufferAttribute(new Float32Array(count), 1);
  const alpha = new InstancedBufferAttribute(new Float32Array(count), 1);
  geometry.setAttribute('streakStart', start);
  geometry.setAttribute('streakEnd', end);
  geometry.setAttribute('streakWidth', width);
  geometry.setAttribute('streakAlpha', alpha);
  geometry.instanceCount = count;
  return { geometry, start, end, width, alpha };
}

export function createStreakMaterial(core: string, glow: string, intensity: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      coreColor: { value: new Color(core) },
      glowColor: { value: new Color(glow) },
      intensity: { value: intensity },
    },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

/** Writes one streak into the buffers; width 0 hides it. */
export function setStreak(buffers: StreakBuffers, index: number, from: Vector3, to: Vector3, width: number, alpha: number): void {
  buffers.start.setXYZ(index, from.x, from.y, from.z);
  buffers.end.setXYZ(index, to.x, to.y, to.z);
  buffers.width.setX(index, width);
  buffers.alpha.setX(index, alpha);
}

export function markStreaksUpdated(buffers: StreakBuffers): void {
  buffers.start.needsUpdate = true;
  buffers.end.needsUpdate = true;
  buffers.width.needsUpdate = true;
  buffers.alpha.needsUpdate = true;
}
