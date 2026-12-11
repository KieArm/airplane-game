import { useEffect, useMemo } from 'react';
import { InstancedBufferAttribute, InstancedBufferGeometry, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';
import { NOISE_GLSL } from '../../shaders/noise';
import { createRng, randomBetween } from '../../game/random';
import { HAZE_COLOR, SUN_COLOR, SUN_DIRECTION } from '../../world/sun';

// Low clouds to fly through: clusters of soft, camera-facing puffs, all in one instanced draw.
// Each puff's shape comes from noise in the shader, so there's no cloud texture to load.

const CLUSTERS = 26;
const PUFFS_PER_CLUSTER = 9;
const FIELD_RADIUS = 3200;
const MIN_ALTITUDE = 480;
const MAX_ALTITUDE = 750;

const VERTEX = /* glsl */ `
attribute vec3 puffCentre;
attribute float puffSize;
attribute float puffSeed;
varying vec2 vUv;
varying float vSeed;
varying float vShade;
#include <fog_pars_vertex>
uniform vec3 sunDirection;

void main() {
  vUv = uv;
  vSeed = puffSeed;
  // Billboard: build the quad in view space around the puff's centre, so it always faces the camera.
  vec4 mvPosition = viewMatrix * vec4(puffCentre, 1.0);
  mvPosition.xy += position.xy * puffSize;
  // Puffs on the sunny side of a cluster are brighter.
  vShade = 0.5 + 0.5 * clamp(dot(normalize(vec3(position.xy, 0.4)), normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz)), -1.0, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 sunColor;
uniform vec3 shadowColor;
varying vec2 vUv;
varying float vSeed;
varying float vShade;
#include <fog_pars_fragment>
${NOISE_GLSL}

void main() {
  vec2 centred = vUv * 2.0 - 1.0;
  float noise = fbm(vec3(centred * 1.8, vSeed * 17.0));
  float edge = 1.0 - smoothstep(0.35, 1.0, length(centred) + (noise - 0.5) * 0.7);
  float alpha = edge * 0.85;
  if (alpha < 0.01) discard;
  vec3 color = mix(shadowColor, sunColor, clamp(vShade * 0.8 + noise * 0.4, 0.0, 1.0));
  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

function createCloudGeometry(): InstancedBufferGeometry {
  const quad = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  geometry.setAttribute('uv', quad.getAttribute('uv'));

  const rng = createRng('clouds');
  const count = CLUSTERS * PUFFS_PER_CLUSTER;
  const centres = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  let n = 0;
  for (let c = 0; c < CLUSTERS; c++) {
    const angle = randomBetween(rng, 0, Math.PI * 2);
    const radius = Math.sqrt(rng()) * FIELD_RADIUS;
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const cy = randomBetween(rng, MIN_ALTITUDE, MAX_ALTITUDE);
    const spread = randomBetween(rng, 60, 140);
    for (let p = 0; p < PUFFS_PER_CLUSTER; p++) {
      centres[n * 3] = cx + randomBetween(rng, -1, 1) * spread * 1.6;
      centres[n * 3 + 1] = cy + randomBetween(rng, -0.3, 0.5) * spread * 0.5;
      centres[n * 3 + 2] = cz + randomBetween(rng, -1, 1) * spread;
      sizes[n] = randomBetween(rng, 90, 190);
      seeds[n] = rng();
      n++;
    }
  }
  geometry.setAttribute('puffCentre', new InstancedBufferAttribute(centres, 3));
  geometry.setAttribute('puffSize', new InstancedBufferAttribute(sizes, 1));
  geometry.setAttribute('puffSeed', new InstancedBufferAttribute(seeds, 1));
  geometry.instanceCount = count;
  return geometry;
}

function createCloudMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        sunDirection: { value: SUN_DIRECTION },
        sunColor: { value: SUN_COLOR.clone().multiplyScalar(1.05) },
        shadowColor: { value: HAZE_COLOR.clone().multiplyScalar(0.72) },
      },
    ]),
    transparent: true,
    depthWrite: false,
    fog: true,
  });
}

export default function CloudLayer() {
  const geometry = useMemo(() => createCloudGeometry(), []);
  const material = useMemo(() => createCloudMaterial(), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );
  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
