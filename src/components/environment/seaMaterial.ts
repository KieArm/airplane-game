import { MeshStandardMaterial, Vector4 } from 'three';
import type { IUniform, Texture } from 'three';
import type { SeaDepth } from '../../world/seaDepth';

// The sea: a noise normal map sampled at four scales, angles and drift directions (so no pattern
// lines up or repeats visibly), colour from the baked water depth (turquoise shallows, deep blue
// offshore), foam along the shore and scattered whitecaps. Built on MeshStandardMaterial, so sky
// reflections, sun glitter and fog all still apply.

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
uniform sampler2D waveMap;
varying vec3 vSeaPos;

// Surface slope (dh/dx, dh/dz) from one sample of the wave normal map.
vec2 waveSample(vec2 uv) {
  vec3 n = texture2D(waveMap, uv).xyz * 2.0 - 1.0;
  return n.xy / max(n.z, 0.2);
}

// Noise height 0..1 from the same texture.
float noiseAt(vec2 uv) {
  return texture2D(waveMap, uv).a;
}

mat2 rotation(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}
`;

const ALBEDO = /* glsl */ `
vec2 depthUv = (vSeaPos.xz - depthBounds.xy) / depthBounds.zw;
float seaDepth = texture2D(depthMap, depthUv).r;
// Outside the baked area the sea is deep.
if (any(lessThan(depthUv, vec2(0.0))) || any(greaterThan(depthUv, vec2(1.0)))) seaDepth = 1.0;

vec3 deepColor = vec3(0.012, 0.06, 0.11);
vec3 midColor = vec3(0.025, 0.17, 0.24);
vec3 shallowColor = vec3(0.09, 0.40, 0.42);
vec3 seaColor = mix(shallowColor, midColor, smoothstep(0.0, 0.25, seaDepth));
seaColor = mix(seaColor, deepColor, smoothstep(0.25, 1.0, seaDepth));

// Foam: a broken band right at the shore, drifting slowly.
float foamNoise = noiseAt(vSeaPos.xz / 60.0 + seaTime * vec2(0.004, 0.003));
float foam = smoothstep(0.06, 0.0, seaDepth - (foamNoise - 0.5) * 0.06) * smoothstep(0.35, 0.6, foamNoise + 0.2);
// Whitecaps: small, scattered breaking crests out in open water.
// Two layers drifting different ways, so caps appear and fade rather than just sliding.
float capNoise = noiseAt(rotation(0.9) * vSeaPos.xz / 70.0 + seaTime * vec2(0.006, -0.004)) * 0.7
  + noiseAt(rotation(2.2) * vSeaPos.xz / 13.0 - seaTime * vec2(0.03, 0.02)) * 0.3;
float whitecap = smoothstep(0.72, 0.78, capNoise) * smoothstep(0.3, 0.7, seaDepth)
  * (1.0 - smoothstep(400.0, 1500.0, length(vSeaPos - cameraPosition)));
foam = max(foam, whitecap * 0.8);
seaColor = mix(seaColor, vec3(0.82, 0.87, 0.9), foam);

diffuseColor.rgb = seaColor;
float seaRoughness = mix(0.12, 0.6, foam);
`;

const NORMAL = /* glsl */ `
#include <normal_fragment_maps>
{
  float distanceToCamera = length(vSeaPos - cameraPosition);
  vec2 p = vSeaPos.xz;
  float t = seaTime;
  // Four layers at different scales, angles and drift directions; the smaller ones fade with
  // distance, where they'd only alias into noise.
  // Past a couple of km a single tile would repeat visibly at grazing angles, so the regular
  // layers hand over to a very large one in the distance.
  float far = smoothstep(1500.0, 5000.0, distanceToCamera);
  vec2 slope = waveSample(rotation(0.0) * p / 160.0 + vec2(t / 70.0, t / 95.0)) * 0.9 * (1.0 - far);
  slope += waveSample(rotation(1.3) * p / 97.0 - vec2(t / 55.0, -t / 80.0)) * 0.7 * (1.0 - far);
  slope += waveSample(rotation(0.7) * p / 900.0 + vec2(t / 400.0, -t / 520.0)) * (0.4 + 0.8 * far);
  slope += waveSample(rotation(2.4) * p / 31.0 + vec2(t / 23.0, t / 37.0)) * 0.5 * (1.0 - smoothstep(300.0, 1600.0, distanceToCamera));
  slope += waveSample(rotation(4.1) * p / 11.0 - vec2(t / 13.0, t / 17.0)) * 0.35 * (1.0 - smoothstep(80.0, 450.0, distanceToCamera));
  slope *= 0.32 * (1.0 - smoothstep(2500.0, 7000.0, distanceToCamera) * 0.7);
  vec3 seaNormal = normalize(vec3(-slope.x, 1.0, -slope.y));
  normal = normalize((viewMatrix * vec4(seaNormal, 0.0)).xyz);
}
`;

export interface SeaMaterial {
  material: MeshStandardMaterial;
  /** Seconds, advanced every frame to animate the waves. */
  time: IUniform<number>;
}

/**
 * Strength of the sun's own reflection off the water. At full strength the glint is far brighter
 * than anything else on screen and the bloom spreads it into a white blob; sky reflections are
 * not affected.
 */
const SUN_GLINT = 0.3;

export function createSeaMaterial(depth: SeaDepth, waveMap: Texture): SeaMaterial {
  const time: IUniform<number> = { value: 0 };
  const material = new MeshStandardMaterial({ roughness: 0.05, metalness: 0, envMapIntensity: 1 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.seaTime = time;
    shader.uniforms.depthMap = { value: depth.texture };
    shader.uniforms.depthBounds = { value: new Vector4(...depth.bounds) };
    shader.uniforms.waveMap = { value: waveMap };
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <worldpos_vertex>', VERTEX_BODY);
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader
      .replace('#include <map_fragment>', ALBEDO)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = seaRoughness;')
      .replace('#include <normal_fragment_maps>', NORMAL)
      .replace('#include <aomap_fragment>', `reflectedLight.directSpecular *= ${SUN_GLINT.toFixed(2)};\n#include <aomap_fragment>`);
  };
  return { material, time };
}
