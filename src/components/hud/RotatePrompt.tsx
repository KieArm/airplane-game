import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import ScreenRotationIcon from '@mui/icons-material/ScreenRotation';
import useGameStore from '../../store/store';
import { isTouchDevice } from '../../input/device';
import { HUD_CYAN, hudDigits } from './hudStyle';

const PORTRAIT = '(orientation: portrait)';

function usePortrait(): boolean {
  const [portrait, setPortrait] = useState(() => window.matchMedia(PORTRAIT).matches);
  useEffect(() => {
    const query = window.matchMedia(PORTRAIT);
    const update = () => setPortrait(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return portrait;
}

/**
 * On a phone or tablet held upright, covers the game with a prompt to turn it sideways: the view
 * and the controls don't fit a tall, narrow screen. A run in progress pauses.
 */
export function RotatePrompt() {
  const portrait = usePortrait() && isTouchDevice;
  const playing = useGameStore((s) => s.phase === 'playing');
  const togglePause = useGameStore((s) => s.togglePause);

  useEffect(() => {
    if (portrait && playing) togglePause();
  }, [portrait, playing, togglePause]);

  if (!portrait) return null;
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        px: 4,
        textAlign: 'center',
        color: 'white',
        backgroundColor: 'rgba(6, 16, 30, 0.92)',
      }}
    >
      <ScreenRotationIcon
        sx={{
          fontSize: 72,
          color: HUD_CYAN,
          animation: 'turnPhone 2s ease-in-out infinite',
          '@keyframes turnPhone': {
            '0%, 20%': { transform: 'rotate(0deg)' },
            '50%, 70%': { transform: 'rotate(-90deg)' },
            '100%': { transform: 'rotate(0deg)' },
          },
        }}
      />
      <Typography sx={{ ...hudDigits, fontSize: 28, textTransform: 'uppercase' }}>Turn your phone sideways</Typography>
      <Typography sx={{ opacity: 0.85 }}>Airplane Game plays in landscape.</Typography>
    </Box>
  );
}
