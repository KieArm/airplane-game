import { forwardRef, useMemo } from 'react';
import { Uniform } from 'three';
import { Effect } from 'postprocessing';
import { plane } from '../flight/planeState';
import { easeOutQuad } from '../flight/easing';
import useGameStore from '../store/store';

/** Blur strength at full turbo. The shader's offsets grow quickly, so keep this small. */
const MAX_STRENGTH = 0.6;

// fragmentShader from: https://docs.pmnd.rs/react-postprocessing/effects/custom-effects
const fragmentShader = `
uniform float strength;

float rand2 (vec2 n) { 
	return fract(sin(dot(n, vec2(12.9898, 4.1414))) * 43758.5453);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 aspectCorrection = vec2(1.0, aspect);

  vec2 dir = normalize(uv - vec2(0.5));
  float dist = length(uv - vec2(0.5));
  float positionalStrength = max(dist - 0.1, 0.0) * 0.1;
  positionalStrength = pow(positionalStrength, 1.5) * 7.0;

  vec4 accum = vec4(0.0);
  for (int i = 0; i < 7; i++) {
    vec2 offs1 = -dir * positionalStrength * strength * ((float(i) + rand2(uv * 5.0)) * 0.2);
    vec2 offs2 = dir * positionalStrength * strength * ((float(i) + rand2(uv * 5.0)) * 0.2);

    accum += texture2D(inputBuffer, uv + offs1);
    accum += texture2D(inputBuffer, uv + offs2);
  }
  accum *= 1.0 / 14.0;

	outputColor = accum;
}`;

class MotionBlurImpl extends Effect {
  constructor() {
    super('MotionBlur', fragmentShader, {
      uniforms: new Map([['strength', new Uniform(0)]]),
    });
  }

  update() {
    const strength = this.uniforms.get('strength');
    // Stays mounted when disabled (swapping effects in the composer rebuilds its passes).
    const enabled = useGameStore.getState().settings.motionBlur;
    if (strength) strength.value = enabled ? easeOutQuad(plane.turbo) * MAX_STRENGTH : 0;
  }
}

export const MotionBlur = forwardRef<MotionBlurImpl>(function MotionBlur(_props, ref) {
  const effect = useMemo(() => new MotionBlurImpl(), []);
  return <primitive ref={ref} object={effect} dispose={null} />;
});
