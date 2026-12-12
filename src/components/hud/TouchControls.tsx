import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Box, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import { releaseTouch, touchInput } from '../../input/touch';
import type { TouchInput } from '../../input/touch';
import { HUD_CYAN, hudDigits, hudPanel } from './hudStyle';

/** Distance the stick's knob can travel from its centre, px. */
const STICK_RANGE = 56;
const STICK_SIZE = 150;
const KNOB_SIZE = 64;

type ButtonKey = keyof Pick<TouchInput, 'fire' | 'turbo' | 'brake'>;

/** Takes a finger for the element it touched, so moving off it doesn't drop it, and blocks scrolling. */
function capture(e: PointerEvent<HTMLElement>): void {
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
}

/** A thumb stick: x steers (roll), up pushes the nose down (like a real stick). */
function Stick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!base.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = base.current.getBoundingClientRect();
    let x = e.clientX - (rect.left + rect.width / 2);
    let y = e.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(x, y);
    if (length > STICK_RANGE) {
      x *= STICK_RANGE / length;
      y *= STICK_RANGE / length;
    }
    setKnob({ x, y });
    touchInput.stickX = x / STICK_RANGE;
    touchInput.stickY = -y / STICK_RANGE;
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
      sx={{ ...hudPanel, position: 'absolute', left: 24, bottom: 24, width: STICK_SIZE, height: STICK_SIZE, borderRadius: '50%', touchAction: 'none' }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: (STICK_SIZE - KNOB_SIZE) / 2 + knob.x,
          top: (STICK_SIZE - KNOB_SIZE) / 2 + knob.y,
          width: KNOB_SIZE,
          height: KNOB_SIZE,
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
      <Typography sx={{ ...hudDigits, fontSize: size > 80 ? 20 : 14, pointerEvents: 'none' }}>{label}</Typography>
    </Box>
  );
}

/**
 * On-screen controls for phones and tablets, shown during a run: a stick and hold-to-use fire,
 * turbo and brake buttons.
 */
export function TouchControls() {
  const playing = useGameStore((s) => s.phase === 'playing');

  useEffect(() => {
    if (!playing) releaseTouch();
  }, [playing]);

  if (!playing) return null;
  return (
    <>
      <Stick />
      <HoldButton input='fire' label='FIRE' size={110} sx={{ right: 24, bottom: 24 }} />
      <HoldButton input='turbo' label='TURBO' size={72} sx={{ right: 150, bottom: 24 }} />
      <HoldButton input='brake' label='BRAKE' size={72} sx={{ right: 150, bottom: 108 }} />
    </>
  );
}
