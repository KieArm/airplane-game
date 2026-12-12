import { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import { comboRemaining } from '../../game/session';

const COMBO_COLOR = '#ffd34d';
const BAR_WIDTH = 64;

/**
 * The combo multiplier, big and gold once it's above x1 (it pops each time it rises), with a bar
 * that drains as the combo window runs out. The bar is set directly each animation frame rather
 * than through React state, so it doesn't re-render the HUD sixty times a second.
 */
export function ComboMeter() {
  const multiplier = useGameStore((s) => s.multiplier);
  const bar = useRef<HTMLDivElement>(null);
  const active = multiplier > 1;

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      if (bar.current) bar.current.style.width = `${comboRemaining() * 100}%`;
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: BAR_WIDTH }}>
      <Typography variant='overline' sx={{ lineHeight: 1.4 }}>
        Combo
      </Typography>
      <Typography
        // A new key restarts the pop animation each time the multiplier changes.
        key={multiplier}
        sx={{
          fontSize: active ? 26 : 20,
          fontWeight: active ? 800 : 500,
          color: active ? COMBO_COLOR : 'inherit',
          lineHeight: 1.1,
          animation: active ? 'comboPop 0.3s ease-out' : 'none',
          '@keyframes comboPop': {
            '0%': { transform: 'scale(1.6)' },
            '100%': { transform: 'scale(1)' },
          },
        }}
      >
        x{multiplier}
      </Typography>
      <Box sx={{ width: BAR_WIDTH, height: 4, mt: 0.5, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.2)', overflow: 'hidden' }}>
        <Box ref={bar} sx={{ height: '100%', width: 0, backgroundColor: COMBO_COLOR }} />
      </Box>
    </Box>
  );
}
