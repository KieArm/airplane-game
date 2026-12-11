import { BufferAttribute, Color, ConeGeometry, CylinderGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// A low-poly snowy conifer, about 12 m tall with its base at y = 0: a trunk and three stacked
// cones. Coloured per vertex (no textures): dark needles with snow towards each tier's top.

const SIDES = 7;
const TRUNK_COLOR = new Color('#4a3a2c');
const NEEDLE_COLOR = new Color('#2b5e3b');
const SNOW_COLOR = new Color('#e8eef5');
/** Each tier: [radius, height, height of its base], metres. */
const TIERS: [number, number, number][] = [
  [3.2, 5.5, 2],
  [2.5, 4.6, 4.6],
  [1.7, 3.8, 7.6],
];

function paint(geometry: BufferGeometry, colorAt: (y: number) => Color): BufferGeometry {
  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) colorAt(positions.getY(i)).toArray(colors, i * 3);
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

export function createTreeGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const trunk = new CylinderGeometry(0.35, 0.5, 3, 5, 1, true);
  trunk.translate(0, 1.5, 0);
  parts.push(paint(trunk, () => TRUNK_COLOR));

  for (const [radius, height, base] of TIERS) {
    const cone = new ConeGeometry(radius, height, SIDES, 1, false);
    cone.translate(0, base + height / 2, 0);
    const snow = new Color();
    // Needles at the cone's rim, snow building up towards its tip. Clamped: rounding puts the rim a
    // hair below `base`, and a negative number to a fractional power is NaN.
    parts.push(
      paint(cone, (y) => {
        const up = Math.min(Math.max((y - base) / height, 0), 1);
        return snow.lerpColors(NEEDLE_COLOR, SNOW_COLOR, Math.pow(up, 2.2) * 0.7);
      })
    );
  }

  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  merged.computeVertexNormals();
  return merged;
}
