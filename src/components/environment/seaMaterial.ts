import { MeshStandardMaterial, Vector4 } from 'three';
import type { IUniform } from 'three';
import type { SeaDepth } from '../../world/seaDepth';
import { NOISE_GLSL } from '../../shaders/noise';

// The sea: waves from a sum of directional sine waves computed in world space (no repeating
// texture, so no visible tiling), fine noise ripples up close, colour from baked water depth
// (turquoise shallows, deep blue offshore) and foam along the shore. Built on
// MeshStandardMaterial, so sky reflections, sun highlights and fog all still apply.

const VERTEX_HEAD = /* glsl */ `
varying vec3 vSeaPos;
`;

const VERTEX_BODY = /* glsl */ `
#include <worldpos_vertex>
vSeaPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform float seaTime;
uniform sampler2D depthMap;
uniform vec4 depthBounds;
varying vec3 vSeaPos;
${NOISE_GLSL}

// Sum of directional waves: returns the surface slope (dh/dx, dh/dz).
vec2 waveSlope(vec2 p, float t) {
  vec2 slope = vec2(0.0);
  // direction (radians), wavelength (m), steepness
  vec3 waves[10];
  waves[0] = vec3(0.3, 71.0, 0.035);
  waves[1] = vec3(1.4, 47.0, 0.035);
  waves[2] = vec3(-0.8, 31.0, 0.04);
  waves[3] = vec3(2.5, 21.0, 0.035);
  waves[4] = vec3(-1.9, 13.0, 0.03);
  waves[5] = vec3(0.7, 8.3, 0.03);
  waves[6] = vec3(-2.8, 5.9, 0.025);
  waves[7] = vec3(1.9, 4.1, 0.02);
  waves[8] = vec3(-0.2, 2.9, 0.018);
  waves[9] = vec3(2.9, 2.2, 0.015);
  // Warp the sample point a little so the crests don't form straight parallel lines.
  p += vec2(valueNoise(vec3(p * 0.013, t * 0.05)), valueNoise(vec3(p.yx * 0.013, t * 0.05 + 7.0))) * 24.0;
  for (int i = 0; i < 10; i++) {
    vec2 direction = vec2(cos(waves[i].x), sin(waves[i].x));
    float k = 6.2831853 / waves[i].y;
    float speed = sqrt(9.81 / k);
    float phase = k * dot(direction, p) - k * speed * t;
    slope += direction * cos(phase) * waves[i].z;
  }
  return slope;
}
`;

const ALBEDO = /* glsl */ `
float seaDepth = texture2D(depthMap, (vSeaPos.xz - depthBounds.xy) / depthBounds.zw).r;
// Outside the baked area the sea is deep.
vec2 depthUv = (vSeaPos.xz - depthBounds.xy) / depthBounds.zw;
if (any(lessThan(depthUv, vec2(0.0))) || any(greaterThan(depthUv, vec2(1.0)))) seaDepth = 1.0;

vec3 deepColor = vec3(0.015, 0.07, 0.12);
vec3 midColor = vec3(0.03, 0.20, 0.27);
vec3 shallowColor = vec3(0.10, 0.42, 0.44);
vec3 seaColor = mix(shallowColor, midColor, smoothstep(0.0, 0.25, seaDepth));
seaColor = mix(seaColor, deepColor, smoothstep(0.25, 1.0, seaDepth));

// Foam: a broken band right at the shore, drifting slowly.
float foamNoise = fbm(vec3(vSeaPos.xz * 0.08, seaTime * 0.15));
float foam = smoothstep(0.06, 0.0, seaDepth - (foamNoise - 0.5) * 0.06) * smoothstep(0.35, 0.6, foamNoise + 0.2);
seaColor = mix(seaColor, vec3(0.85, 0.9, 0.92), foam);

diffuseColor.rgb = seaColor;
float seaRoughness = mix(0.06, 0.6, foam);
`;

const NORMAL = /* glsl */ `
#include <normal_fragment_maps>
{
  float distanceToCamera = length(vSeaPos - cameraPosition);
  // Waves flatten into the distance: tiny far-away waves would only alias.
  float waveFade = 1.0 - smoothstep(600.0, 3000.0, distanceToCamera);
  vec2 slope = waveSlope(vSeaPos.xz, seaTime) * waveFade;
  float rippleFade = 1.0 - smoothstep(40.0, 250.0, distanceToCamera);
  vec3 q = vec3(vSeaPos.xz * 0.7, seaTime * 0.6);
  float r0 = valueNoise(q);
  slope += vec2(valueNoise(q + vec3(0.2, 0.0, 0.0)) - r0, valueNoise(q + vec3(0.0, 0.2, 0.0)) - r0) * 0.6 * rippleFade;
  vec3 seaNormal = normalize(vec3(-slope.x, 1.0, -slope.y));
  normal = normalize((viewMatrix * vec4(seaNormal, 0.0)).xyz);
}
`;

export interface SeaMaterial {
  material: MeshStandardMaterial;
  /** Seconds, advanced every frame to animate the waves. */
  time: IUniform<number>;
}

export function createSeaMaterial(depth: SeaDepth): SeaMaterial {
  const time: IUniform<number> = { value: 0 };
  const material = new MeshStandardMaterial({ roughness: 0.06, metalness: 0, envMapIntensity: 1 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = time;
    shader.uniforms.depthMap = { value: depth.texture };
    shader.uniforms.depthBounds = { value: new Vector4(...depth.bounds) };
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <worldpos_vertex>', VERTEX_BODY);
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader
      .replace('#include <map_fragment>', ALBEDO)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = seaRoughness;')
      .replace('#include <normal_fragment_maps>', NORMAL);
  };
  return { material, time };
}
