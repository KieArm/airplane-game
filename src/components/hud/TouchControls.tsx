import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Box, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import { releaseTouch, touchInput } from '../../input/touch';
import type { TouchInput } from '../../input/touch';
import { HUD_CYAN, hudDigits, hudPanel } from './hudStyle';
import { useUiScale } from './useUiScale';

// Sizes and gaps in px at full size; they're multiplied by the touch scale (useUiScale), so the
// stick and buttons shrink on short screens but stay big enough for a thumb.
/** Distance the stick's knob can travel from its centre. */
const STICK_RANGE = 56;
const STICK_SIZE = 150;
const KNOB_SIZE = 64;
const EDGE_GAP = 24;
const FIRE_SIZE = 110;
const SMALL_BUTTON_SIZE = 72;

type ButtonKey = keyof Pick<TouchInput, 'fire' | 'turbo' | 'brake'>;

/** Takes a finger for the element it touched, so moving off it doesn't drop it, and blocks scrolling. */
function capture(e: PointerEvent<HTMLElement>): void {
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
}

/** A thumb stick: x steers (roll), up pushes the nose down (like a real stick). */
function Stick({ scale }: { scale: number }) {
  const base = useRef<HTMLDivElement>(null);
  const range = STICK_RANGE * scale;
  const size = STICK_SIZE * scale;
  const knobSize = KNOB_SIZE * scale;
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!base.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = base.current.getBoundingClientRect();
    let x = e.clientX - (rect.left + rect.width / 2);
    let y = e.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(x, y);
    if (length > range) {
      x *= range / length;
      y *= range / length;
    }
    setKnob({ x, y });
    touchInput.stickX = x / range;
    touchInput.stickY = -y / range;
  };
  const release = () => {
    setKnob({ x: 0, y: 0 });
    touchInput.stickX = 0;
    touchInput.stickY = 0;
  };

  return (
    <Box
      ref={base}
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        capture(e);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      sx={{ ...hudPanel, position: 'absolute', left: EDGE_GAP * scale, bottom: EDGE_GAP * scale, width: size, height: size, borderRadius: '50%', touchAction: 'none' }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: (size - knobSize) / 2 + knob.x,
          top: (size - knobSize) / 2 + knob.y,
          width: knobSize,
          height: knobSize,
          borderRadius: '50%',
          backgroundColor: 'rgba(56, 232, 255, 0.45)',
          border: `2px solid ${HUD_CYAN}`,
          boxShadow: '0 0 12px rgba(56, 232, 255, 0.6)',
          pointerEvents: 'none',
        }}
      />
    </Box>
  );
}

function HoldButton({ input, label, size, sx }: { input: ButtonKey; label: string; size: number; sx: object }) {
  const [held, setHeld] = useState(false);
  const set = (value: boolean) => {
    touchInput[input] = value;
    setHeld(value);
  };
  return (
    <Box
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        capture(e);
        set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      sx={{
        ...hudPanel,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: '50%',
        touchAction: 'none',
        backgroundColor: held ? 'rgba(56, 232, 255, 0.45)' : 'rgba(8, 20, 38, 0.55)',
        borderColor: held ? HUD_CYAN : 'rgba(56, 232, 255, 0.45)',
        boxShadow: held ? '0 0 18px rgba(56, 232, 255, 0.8)' : '0 0 12px rgba(56, 232, 255, 0.25)',
        ...sx,
      }}
    >
      <Typography sx={{ ...hudDigits, fontSize: size * 0.185, pointerEvents: 'none' }}>{label}</Typography>
    </Box>
  );
}

/**
 * On-screen controls for phones and tablets, shown during a run: a stick and hold-to-use fire,
 * turbo and brake buttons.
 */
export function TouchControls() {
  const playing = useGameStore((s) => s.phase === 'playing');
  const { touch } = useUiScale();
  const gap = EDGE_GAP * touch;
  const fire = FIRE_SIZE * touch;
  const small = SMALL_BUTTON_SIZE * touch;

  useEffect(() => {
    if (!playing) releaseTouch();
  }, [playing]);

  if (!playing) return null;
  return (
    <>
      <Stick scale={touch} />
      <HoldButton input='fire' label='FIRE' size={fire} sx={{ right: gap, bottom: gap }} />
      <HoldButton input='turbo' label='TURBO' size={small} sx={{ right: gap * 1.7 + fire, bottom: gap }} />
      <HoldButton input='brake' label='BRAKE' size={small} sx={{ right: gap * 1.7 + fire, bottom: gap * 1.5 + small }} />
    </>
  );
}
