import { MeshStandardMaterial, Vector4 } from 'three';
import type { Texture } from 'three';
import type { TerrainBake } from '../../world/terrainBake';

// The terrain's own texture is far too low-resolution at this scale, so the surface is shaded
// procedurally instead: snow on gentle slopes, layered rock on steep ones, variation at several
// scales from a tiling noise texture, and the baked sun-shadow / occlusion terms from
// `terrainBake`. Built on MeshStandardMaterial, so lights, fog and shadows keep working.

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
uniform sampler2D noiseMap;
varying vec3 vTerrainPos;
varying vec3 vTerrainNormal;

// Noise height 0..1 at a world position projected onto the ground plane, tiling every tileSize m.
float noiseAt(vec2 p, float tileSize) {
  return texture2D(noiseMap, p / tileSize).a;
}

// Surface slope (d/du, d/dv) of the noise from its normal channels.
vec2 noiseSlope(vec2 uv) {
  vec3 n = texture2D(noiseMap, uv).xyz * 2.0 - 1.0;
  return n.xy / max(n.z, 0.2);
}
`;

const ALBEDO = /* glsl */ `
vec3 p = vTerrainPos;
vec2 bakeUv = (p.xz - bakeBounds.xy) / bakeBounds.zw;
vec4 bake = texture2D(bakeMap, bakeUv);
// Outside the baked area (the distant islands): no baked shadow or occlusion.
if (any(lessThan(bakeUv, vec2(0.0))) || any(greaterThan(bakeUv, vec2(1.0)))) bake = vec4(1.0);
vec3 terrainNormal = normalize(vTerrainNormal);
float slope = 1.0 - terrainNormal.y;

// Offsets stop the three scales lining up where their tiles repeat.
float broad = noiseAt(p.xz, 670.0);
float medium = noiseAt(p.xz + vec2(173.0, 91.0), 90.0);
float fine = noiseAt(p.xz + vec2(37.0, 211.0), 11.0);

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
// Small-scale bumps, fading out with distance so far slopes don't shimmer. Flat ground takes them
// from above; steep rock from the side, so cliffs don't get stretched streaks.
{
  float distanceFade = 1.0 - smoothstep(150.0, 900.0, length(vTerrainPos - cameraPosition));
  vec2 fromAbove = noiseSlope(vTerrainPos.xz / BUMP_TILE);
  vec3 bumpWorld = vec3(fromAbove.x, 0.0, fromAbove.y);
  float steep = smoothstep(0.3, 0.6, slope);
  if (steep > 0.0) {
    bool facesX = abs(terrainNormal.x) > abs(terrainNormal.z);
    vec2 side = noiseSlope((facesX ? vTerrainPos.zy : vTerrainPos.xy) / BUMP_TILE);
    vec3 sideWorld = facesX ? vec3(0.0, side.y, side.x) : vec3(side.x, side.y, 0.0);
    bumpWorld = mix(bumpWorld, sideWorld, steep);
  }
  bumpWorld -= dot(bumpWorld, terrainNormal) * terrainNormal;
  normal = normalize(normal - (viewMatrix * vec4(bumpWorld, 0.0)).xyz * BUMP_STRENGTH * distanceFade);
}
`;

/** Size of one tile of the bump noise, metres, and how strongly it tilts the surface. */
const BUMP_TILE = 24;
const BUMP_STRENGTH = 0.5;

export function createTerrainMaterial(bake: TerrainBake, noiseMap: Texture): MeshStandardMaterial {
  // Less sky light than the default, so sunlit and shaded slopes keep their contrast.
  const material = new MeshStandardMaterial({ roughness: 0.8, metalness: 0, envMapIntensity: 0.55 });
  material.defines = { BUMP_TILE: BUMP_TILE.toFixed(1), BUMP_STRENGTH: BUMP_STRENGTH.toFixed(2) };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.bakeMap = { value: bake.texture };
    shader.uniforms.bakeBounds = { value: new Vector4(...bake.bounds) };
    shader.uniforms.noiseMap = { value: noiseMap };
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <worldpos_vertex>', VERTEX_BODY);
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader
      .replace('#include <map_fragment>', ALBEDO)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = terrainRoughness;')
      .replace('#include <normal_fragment_maps>', DETAIL_BUMP);
  };
  return material;
}
