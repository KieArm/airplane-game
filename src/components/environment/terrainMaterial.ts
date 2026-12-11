import { MeshStandardMaterial, Vector4 } from 'three';
import type { TerrainBake } from '../../world/terrainBake';
import { NOISE_GLSL } from '../../shaders/noise';

// The terrain's own texture is far too low-resolution at this scale, so the surface is shaded
// procedurally instead: snow on gentle slopes, layered rock on steep ones, world-space noise for
// detail at several scales, and the baked sun-shadow / occlusion terms from `terrainBake`.
// Built on MeshStandardMaterial, so lights, fog and shadows keep working.

const VERTEX_HEAD = /* glsl */ `
varying vec3 vTerrainPos;
varying vec3 vTerrainNormal;
`;

const VERTEX_BODY = /* glsl */ `
#include <worldpos_vertex>
vTerrainPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vTerrainNormal = normalize(mat3(modelMatrix) * objectNormal);
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D bakeMap;
uniform vec4 bakeBounds;
varying vec3 vTerrainPos;
varying vec3 vTerrainNormal;
${NOISE_GLSL}
`;

const ALBEDO = /* glsl */ `
vec3 p = vTerrainPos;
vec2 bakeUv = (p.xz - bakeBounds.xy) / bakeBounds.zw;
vec4 bake = texture2D(bakeMap, bakeUv);
// Outside the baked area (the distant islands): no baked shadow, and the mesh's own normal.
if (any(lessThan(bakeUv, vec2(0.0))) || any(greaterThan(bakeUv, vec2(1.0)))) {
  vec3 meshNormal = normalize(vTerrainNormal);
  bake = vec4(1.0, 1.0, meshNormal.xz * 0.5 + 0.5);
}
// Smooth normal baked from the heightmap (the mesh normals are faceted by its big triangles).
vec2 normalXZ = bake.ba * 2.0 - 1.0;
vec3 terrainNormal = normalize(vec3(normalXZ.x, sqrt(max(1.0 - dot(normalXZ, normalXZ), 0.0)), normalXZ.y));
// Underwater skirt and steep cliffs the heightmap can't resolve: fall back to the mesh normal.
terrainNormal = normalize(mix(terrainNormal, normalize(vTerrainNormal), smoothstep(0.75, 0.95, 1.0 - normalize(vTerrainNormal).y)));
float slope = 1.0 - terrainNormal.y;

float broad = fbm(p * 0.006);
float medium = fbm(p * 0.045);
float fine = valueNoise(p * 0.6);

// Snow settles on gentle slopes; the noise breaks up the snow line.
float snowLine = 0.36 + (broad - 0.5) * 0.25 + (medium - 0.5) * 0.12;
float snow = smoothstep(snowLine + 0.11, snowLine - 0.09, slope);

// Rock: horizontal strata, warped by noise, in cool greys with a hint of brown.
float strata = sin(p.y * 0.12 + medium * 6.0) * 0.5 + 0.5;
vec3 rock = mix(vec3(0.23, 0.22, 0.23), vec3(0.42, 0.37, 0.32), strata);
rock = mix(rock, vec3(0.30, 0.31, 0.34), fine * 0.4);
rock *= 0.75 + 0.5 * medium;

vec3 snowColor = vec3(0.80, 0.84, 0.90) * (0.93 + 0.07 * fine) * (0.95 + 0.1 * broad);
// Wind-scoured, icy patches on the flats.
snowColor = mix(snowColor, vec3(0.70, 0.80, 0.88), smoothstep(0.62, 0.75, broad) * 0.5);

// Dark shingle along the waterline.
float shore = 1.0 - smoothstep(2.0, 10.0, p.y);
vec3 albedo = mix(rock, snowColor, snow);
albedo = mix(albedo, vec3(0.16, 0.17, 0.18) * (0.8 + 0.4 * fine), shore * 0.85);

// Baked terrain shadows (tinted blue, like skylight) and valley occlusion.
albedo *= mix(vec3(0.40, 0.48, 0.66), vec3(1.0), bake.r);
albedo *= bake.g;

diffuseColor.rgb = albedo;
float terrainRoughness = mix(0.85, 0.6, snow);
`;

const DETAIL_BUMP = /* glsl */ `
#include <normal_fragment_maps>
normal = normalize((viewMatrix * vec4(terrainNormal, 0.0)).xyz);
// Small-scale bumps from noise, fading out with distance so far slopes don't shimmer.
{
  float distanceFade = 1.0 - smoothstep(150.0, 900.0, length(vTerrainPos - cameraPosition));
  vec3 q = vTerrainPos * 0.25;
  float h0 = fbm(q);
  float e = 0.35;
  vec3 gradient = vec3(fbm(q + vec3(e, 0.0, 0.0)) - h0, fbm(q + vec3(0.0, e, 0.0)) - h0, fbm(q + vec3(0.0, 0.0, e)) - h0) / e;
  vec3 bumpWorld = gradient - dot(gradient, terrainNormal) * terrainNormal;
  normal = normalize(normal - (viewMatrix * vec4(bumpWorld, 0.0)).xyz * 0.9 * distanceFade);
}
`;

export function createTerrainMaterial(bake: TerrainBake): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.bakeMap = { value: bake.texture };
    shader.uniforms.bakeBounds = { value: new Vector4(...bake.bounds) };
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <worldpos_vertex>', VERTEX_BODY);
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader
      .replace('#include <map_fragment>', ALBEDO)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = terrainRoughness;')
      .replace('#include <normal_fragment_maps>', DETAIL_BUMP);
  };
  return material;
}
