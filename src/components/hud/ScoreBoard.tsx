import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import { ComboMeter } from './ComboMeter';
import { HUD_RED, hudDigits, hudLabel, hudPanel } from './hudStyle';
import { useUiScale } from './useUiScale';

/** Seconds left at which the clock turns red and pulses. */
const LOW_TIME = 10;
/** Slant of the side panels, degrees. */
const SLANT = 12;

/** A panel slanted like an arcade cabinet's score box; `lean` sets which way. */
function SlantedPanel({ lean, children }: { lean: 'left' | 'right'; children: ReactNode }) {
  const skew = lean === 'left' ? SLANT : -SLANT;
  return (
    <Box sx={{ ...hudPanel, transform: `skewX(${skew}deg)`, px: 2.5, py: 0.75, minWidth: 120 }}>
      <Box sx={{ transform: `skewX(${-skew}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>{children}</Box>
    </Box>
  );
}

function TimeBadge() {
  const timeLeft = useGameStore((s) => s.timeLeft);
  const low = timeLeft <= LOW_TIME;
  return (
    <Box
      sx={{
        ...hudPanel,
        width: 92,
        height: 92,
        borderRadius: '50%',
        borderWidth: 2,
        borderColor: low ? HUD_RED : 'rgba(56, 232, 255, 0.8)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        mx: -1,
        zIndex: 1,
        position: 'relative',
        animation: low ? 'timePulse 1s ease-in-out infinite' : 'none',
        '@keyframes timePulse': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.08)' },
        },
      }}
    >
      <Typography sx={{ ...hudDigits, fontSize: 44, color: low ? HUD_RED : 'white' }}>{timeLeft}</Typography>
      <Typography sx={hudLabel}>Time</Typography>
    </Box>
  );
}

/** Score on the left, the clock in a big badge in the middle, combo on the right. */
export function ScoreBoard() {
  const score = useGameStore((s) => s.score);
  const { hud } = useUiScale();
  return (
    <Box sx={{ position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', pointerEvents: 'none', zoom: hud }}>
      <SlantedPanel lean='left'>
        <Typography sx={hudLabel}>Score</Typography>
        <Typography sx={{ ...hudDigits, fontSize: 28 }}>{score.toLocaleString()}</Typography>
      </SlantedPanel>
      <TimeBadge />
      <SlantedPanel lean='right'>
        <ComboMeter />
      </SlantedPanel>
    </Box>
  );
}
