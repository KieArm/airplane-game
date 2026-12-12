import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sprite, SpriteMaterial, Vector3 } from 'three';
import type { CanvasTexture } from 'three';
import { POPUP_LIFETIME, popups } from '../game/popups';
import { LABEL_HEIGHT, LABEL_WIDTH, createLabelTexture, drawLabel } from './effects/popupLabel';

/** On-screen height of a label (sizeAttenuation off, so it's the same at any distance). */
const LABEL_SIZE = 0.055;
/** How far a label rises over its life, and the gap between stacked rows, as angles (radians). */
const RISE = 0.07;
const START_LIFT = 0.03;
const ROW_GAP = 0.032;
/** A label starts POP_SCALE times its size and settles over POP_TIME seconds; fades over FADE_TIME. */
const POP_SCALE = 1.5;
const POP_TIME = 0.15;
const FADE_TIME = 0.35;

interface Slot {
  sprite: Sprite;
  material: SpriteMaterial;
  texture: CanvasTexture;
  shownId: number;
}

const up = new Vector3();
const cameraPosition = new Vector3();

// Draws the score pop-ups from game/popups: one sprite per pool slot, always on top. Offsets are
// scaled by distance, so a label rises the same amount on screen whether it's near or far.
export default function ScorePopups() {
  const slots = useMemo<Slot[]>(
    () =>
      popups.map(() => {
        const texture = createLabelTexture();
        const material = new SpriteMaterial({
          map: texture,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          sizeAttenuation: false,
          toneMapped: false,
          fog: false,
        });
        const sprite = new Sprite(material);
        sprite.renderOrder = 20;
        sprite.visible = false;
        return { sprite, material, texture, shownId: 0 };
      }),
    []
  );

  useEffect(
    () => () => {
      for (const { material, texture } of slots) {
        texture.dispose();
        material.dispose();
      }
    },
    [slots]
  );

  useFrame(({ camera }) => {
    // From the world matrix: the chase camera sets its matrix directly, so camera.position is stale.
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    cameraPosition.setFromMatrixPosition(camera.matrixWorld);
    popups.forEach((popup, i) => {
      const slot = slots[i];
      const { sprite, material } = slot;
      sprite.visible = popup.active;
      if (!popup.active) return;
      if (slot.shownId !== popup.id) {
        drawLabel(slot.texture, popup.text, popup.kind);
        slot.shownId = popup.id;
      }
      const distance = cameraPosition.distanceTo(popup.position);
      const lift = START_LIFT + (popup.age / POPUP_LIFETIME) * RISE - popup.row * ROW_GAP;
      sprite.position.copy(popup.position).addScaledVector(up, lift * distance);
      const pop = popup.age < POP_TIME ? POP_SCALE - (POP_SCALE - 1) * (popup.age / POP_TIME) : 1;
      sprite.scale.set((LABEL_SIZE * LABEL_WIDTH * pop) / LABEL_HEIGHT, LABEL_SIZE * pop, 1);
      material.opacity = Math.min(1, (POPUP_LIFETIME - popup.age) / FADE_TIME);
    });
  });

  return (
    <>
      {slots.map(({ sprite }) => (
        <primitive key={sprite.uuid} object={sprite} />
      ))}
    </>
  );
}
