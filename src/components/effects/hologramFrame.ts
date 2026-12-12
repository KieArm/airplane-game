import { Color, DoubleSide, ShaderMaterial } from 'three';

// The ring's frame as a hologram: a see-through tube that glows at its silhouette (where the
// surface turns away from the camera) and is faint face-on, cut into short segments that crawl
// around the ring, with a slight flicker. It blends normally rather than additively, so it stays
// cyan against bright snow instead of washing out to white; brightness above 1 feeds the bloom.

/** The hologram's colour: cyan, matching the ring marker and the beam. */
export const HOLOGRAM_COLOR = '#38e8ff';
/** Segments around the ring, and how far they crawl, segments per second. */
const SEGMENTS = 48;
const CRAWL_SPEED = 0.6;

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-viewPosition.xyz);
    vUv = uv;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);
    // Narrow gaps between segments, crawling around the ring.
    float segment = step(0.12, fract(vUv.x * ${SEGMENTS}.0 + uTime * ${CRAWL_SPEED}));
    float flicker = 0.93 + 0.07 * sin(uTime * 37.0) * sin(uTime * 11.0);
    float glow = (0.5 + 2.2 * rim) * mix(0.35, 1.0, segment) * flicker;
    gl_FragColor = vec4(uColor * glow * uStrength, (0.3 + 0.7 * rim) * mix(0.4, 1.0, segment));
  }
`;

/** `strength` scales brightness: 1 for the active ring, lower for the next-ring preview. */
export function createHologramFrameMaterial(strength: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(HOLOGRAM_COLOR) },
      uStrength: { value: strength },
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
