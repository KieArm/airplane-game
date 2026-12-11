import { BackSide, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';
import type { IUniform } from 'three';
import { NOISE_GLSL } from '../../shaders/noise';
import { HORIZON_COLOR, SUN_COLOR, SUN_DIRECTION, ZENITH_COLOR } from '../../world/sun';

// A stylised sky dome: zenith-to-horizon gradient, a warm sun disc and glow, and drifting
// procedural clouds lit from the sun's side. Drawn behind everything (depth pinned to the far plane).

const VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  vec4 clip = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
  gl_Position = clip.xyww;
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 sunDirection;
uniform vec3 sunColor;
uniform vec3 zenithColor;
uniform vec3 horizonColor;
uniform float skyTime;
uniform vec3 fogColor;
varying vec3 vDirection;
${NOISE_GLSL}

void main() {
  vec3 dir = normalize(vDirection);
  float height = dir.y;

  vec3 sky = mix(horizonColor, zenithColor, pow(smoothstep(-0.02, 0.55, height), 0.65));
  // Below the horizon the sky is only seen past the sea's edge: keep it the haze colour.
  sky = mix(horizonColor * 0.95, sky, smoothstep(-0.04, 0.0, height));

  float toSun = max(dot(dir, sunDirection), 0.0);
  vec3 glow = sunColor * (pow(toSun, 600.0) * 30.0 + pow(toSun, 48.0) * 0.55 + pow(toSun, 6.0) * 0.18);

  // Clouds: noise projected onto a flat layer overhead, thinning towards the horizon.
  vec3 color = sky;
  if (height > 0.0) {
    vec2 layer = dir.xz / (height + 0.12);
    vec3 q = vec3(layer * 1.4 + vec2(skyTime * 0.004, skyTime * 0.002), 0.0);
    float density = fbm(q) * 0.75 + fbm(q * 3.1 + 4.0) * 0.25;
    float coverage = smoothstep(0.46, 0.72, density) * smoothstep(0.0, 0.22, height);
    // Lit edge: brighter where the cloud thins towards the sun.
    float lit = clamp(0.55 + (density - 0.55) * -1.5 + pow(toSun, 4.0) * 0.6, 0.0, 1.2);
    vec3 cloudColor = mix(vec3(0.62, 0.68, 0.78), vec3(1.0, 0.97, 0.93), lit) * 1.05;
    color = mix(sky, cloudColor, coverage * 0.9);
    glow *= 1.0 - coverage * 0.85;
  }

  gl_FragColor = vec4(color + glow, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Fade into the fog colour at and below the horizon, at the same stage three applies fog to
  // other materials (after tone mapping), so the hazy sea and the sky meet without a seam.
  gl_FragColor.rgb = mix(fogColor, gl_FragColor.rgb, smoothstep(-0.005, 0.09, height));
}
`;

export interface SkyMaterial {
  material: ShaderMaterial;
  time: IUniform<number>;
}

export function createSkyMaterial(): SkyMaterial {
  const time: IUniform<number> = { value: 0 };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      sunDirection: { value: SUN_DIRECTION },
      sunColor: { value: SUN_COLOR },
      zenithColor: { value: ZENITH_COLOR },
      horizonColor: { value: HORIZON_COLOR },
      skyTime: time,
    },
    side: BackSide,
    depthWrite: false,
    // Only so three keeps the fogColor uniform in sync with the scene's fog.
    fog: true,
  });
  return { material, time };
}
