import { Color, DoubleSide, ShaderMaterial } from 'three';
import { HOLOGRAM_COLOR } from './hologramFrame';

// The film across the ring's opening: a band of chevrons just inside the frame that point to the
// centre and flow inwards, like a funnel, over a faint fill with scanlines drifting up. The middle
// stays almost clear so the view through the ring is open.

/** Chevrons around the band. */
const CHEVRONS = 12;
/** How fast the chevrons flow inwards, rows per second. */
const FLOW_SPEED = 0.9;
/** Scanlines across the opening. */
const SCANLINES = 40;

const vertexShader = /* glsl */ `
  varying vec2 vPosition;
  void main() {
    vPosition = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  #define PI 3.14159265
  uniform vec3 uColor;
  uniform float uRadius;
  uniform float uBand;
  uniform float uTime;
  varying vec2 vPosition;
  void main() {
    float r = length(vPosition);
    // 0 at the inner edge of the chevron band, 1 at the frame.
    float t = clamp((r - (uRadius - uBand)) / uBand, 0.0, 1.0);
    float inBand = step(uRadius - uBand, r);
    // Across one chevron: 0 at its centre line, 0.5 halfway to the next.
    float across = abs(fract(atan(vPosition.y, vPosition.x) / (2.0 * PI) * ${CHEVRONS}.0) - 0.5);
    // Rows of "V"s whose points face the centre, flowing inwards.
    float row = fract(t * 2.0 - across * 1.6 + uTime * ${FLOW_SPEED});
    float chevron = inBand * step(row, 0.3) * step(across, 0.36) * smoothstep(0.0, 0.35, t);

    float scan = 0.5 + 0.5 * sin((vPosition.y / uRadius) * ${SCANLINES}.0 * PI - uTime * 3.0);
    float fill = (0.04 + 0.06 * scan) * smoothstep(0.3 * uRadius, uRadius, r);

    float alpha = max(chevron * 0.75, fill);
    gl_FragColor = vec4(uColor * (1.0 + chevron * 1.5), alpha);
  }
`;

/** `radius` is the opening's radius; `band` the width of the chevron band inside it, metres. */
export function createHologramMembraneMaterial(radius: number, band: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(HOLOGRAM_COLOR) },
      uRadius: { value: radius },
      uBand: { value: band },
      uTime: { value: 0 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  });
}
