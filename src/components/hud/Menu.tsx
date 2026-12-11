import type { MouseEvent } from 'react';
import { Box, Button, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import type { GamePhase } from '../../store/store';
import { Keycap } from './Keycap';
import { glassPanel } from './glass';

const SCREENS: Record<Exclude<GamePhase, 'playing'>, { title: string; action: string; key: string }> = {
  menu: { title: 'Airplane Game', action: 'Start', key: 'Enter' },
  crashed: { title: 'Crashed!', action: 'Try again', key: 'R' },
  timeUp: { title: "Time's up!", action: 'Play again', key: 'R' },
};

export const Menu = () => {
  const phase = useGameStore((s) => s.phase);
  const startRun = useGameStore((s) => s.startRun);
  const score = useGameStore((s) => s.score);
  const best = useGameStore((s) => s.best);
  const newBest = useGameStore((s) => s.newBest);
  const seed = useGameStore((s) => s.seed);

  if (phase === 'playing') return null;
  const start = (e: MouseEvent<HTMLButtonElement>) => {
    startRun();
    // Blur, so Space (fire) can't press the button again later.
    e.currentTarget.blur();
  };
  const { title, action, key } = SCREENS[phase];
  const showResult = phase !== 'menu';

  return (
    <Box
      sx={{ ...glassPanel, position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', minWidth: 300 }}
      textAlign='center'
      p={3}
      display='flex'
      flexDirection='column'
      alignItems='center'
      gap={1.5}
    >
      <Typography sx={{ fontSize: 30, fontWeight: 600 }}>{title}</Typography>
      {showResult && (
        <>
          <Typography sx={{ fontSize: 22 }}>{score.toLocaleString()} points</Typography>
          <Typography variant='body2'>{newBest ? 'New best!' : `Best: ${best.toLocaleString()}`}</Typography>
        </>
      )}
      {!showResult && (
        <Typography variant='body2' sx={{ maxWidth: 320, opacity: 0.9 }}>
          Fly through rings for time, shoot balloons, tanks and blimps for points. Chain them for a combo.
          {best > 0 && ` Best: ${best.toLocaleString()}.`}
        </Typography>
      )}
      <Button size='large' variant='contained' onClick={start}>
        {action}
      </Button>
      <Typography variant='caption' sx={{ opacity: 0.8 }}>
        or press <Keycap label={key} wide={key.length > 1} /> · Course: {seed}
      </Typography>
    </Box>
  );
};
