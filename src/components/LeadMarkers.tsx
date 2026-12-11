import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SpriteMaterial } from 'three';
import type { Sprite } from 'three';
import { targets, TARGET_KINDS } from '../game/targets';
import { leadPoint } from '../game/lead';
import useGameStore from '../store/store';

/** Marker size as a fraction of the screen height (sizeAttenuation off: same size at any range). */
const MARKER_SIZE = 0.035;
const MARKER_COLOR = '#ff5f4a';
const TEXTURE_SIZE = 64;

/** A hollow diamond with a dot in the middle, drawn once into a texture. */
function createMarkerTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const context = canvas.getContext('2d');
  if (context) {
    const middle = TEXTURE_SIZE / 2;
    const reach = TEXTURE_SIZE * 0.42;
    context.strokeStyle = 'white';
    context.fillStyle = 'white';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(middle, middle - reach);
    context.lineTo(middle + reach, middle);
    context.lineTo(middle, middle + reach);
    context.lineTo(middle - reach, middle);
    context.closePath();
    context.stroke();
    context.beginPath();
    context.arc(middle, middle, 4, 0, Math.PI * 2);
    context.fill();
  }
  return new CanvasTexture(canvas);
}

// Shows where to aim at each blimp: where a bullet fired now would meet it as it moves along its
// orbit. Balloons barely move, so they don't get one.
export default function LeadMarkers() {
  const playing = useGameStore((s) => s.phase === 'playing');
  const material = useMemo(
    () => new SpriteMaterial({ map: createMarkerTexture(), color: MARKER_COLOR, sizeAttenuation: false, depthTest: false, toneMapped: false, fog: false }),
    []
  );
  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material]
  );
  const sprites = useRef<(Sprite | null)[]>([]);

  useFrame(() => {
    const blimps = targets.filter((target) => target.kind === 'blimp');
    sprites.current.forEach((sprite, i) => {
      if (!sprite) return;
      const blimp = blimps[i];
      sprite.visible = playing && !!blimp?.alive && leadPoint(blimp, sprite.position);
    });
  });

  return (
    <>
      {Array.from({ length: TARGET_KINDS.blimp.count }, (_, i) => (
        <sprite
          key={i}
          ref={(sprite) => (sprites.current[i] = sprite)}
          material={material}
          scale={MARKER_SIZE}
          renderOrder={10}
          visible={false}
        />
      ))}
    </>
  );
}
