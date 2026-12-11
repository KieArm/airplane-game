import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Box, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import { releaseTouch, touchInput } from '../../input/touch';
import type { TouchInput } from '../../input/touch';
import { recentreTilt } from '../../input/tilt';
import { glassPanel } from './glass';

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
      sx={{ ...glassPanel, position: 'absolute', left: 24, bottom: 24, width: STICK_SIZE, height: STICK_SIZE, borderRadius: '50%', touchAction: 'none' }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: (STICK_SIZE - KNOB_SIZE) / 2 + knob.x,
          top: (STICK_SIZE - KNOB_SIZE) / 2 + knob.y,
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          borderRadius: '50%',
          backgroundColor: 'rgba(255, 255, 255, 0.55)',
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
      display='flex'
      alignItems='center'
      justifyContent='center'
      sx={{
        ...glassPanel,
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: '50%',
        touchAction: 'none',
        backgroundColor: held ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 255, 255, 0.12)',
        ...sx,
      }}
    >
      <Typography sx={{ fontWeight: 700, fontSize: size > 80 ? 18 : 13, pointerEvents: 'none' }}>{label}</Typography>
    </Box>
  );
}

/**
 * On-screen controls for phones and tablets, shown during a run: a stick (unless steering by tilt)
 * and hold-to-use fire, turbo and brake buttons. Taking a tilt reading as "level" whenever play
 * starts or resumes, so the phone can be held at any comfortable angle.
 */
export function TouchControls() {
  const playing = useGameStore((s) => s.phase === 'playing');
  const tilt = useGameStore((s) => s.settings.steering === 'tilt');

  useEffect(() => {
    if (playing && tilt) recentreTilt();
    if (!playing) releaseTouch();
  }, [playing, tilt]);

  if (!playing) return null;
  return (
    <>
      {!tilt && <Stick />}
      <HoldButton input='fire' label='FIRE' size={110} sx={{ right: 24, bottom: 24 }} />
      <HoldButton input='turbo' label='TURBO' size={72} sx={{ right: 150, bottom: 24 }} />
      <HoldButton input='brake' label='BRAKE' size={72} sx={{ right: 150, bottom: 108 }} />
    </>
  );
}
