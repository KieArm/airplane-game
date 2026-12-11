import { Box, Button, Typography } from '@mui/material';
import useGameStore from '../store/store';
import type { GamePhase } from '../store/store';

const TITLES: Record<Exclude<GamePhase, 'playing'>, { title: string; action: string }> = {
  menu: { title: 'Airplane Demo', action: 'Start' },
  crashed: { title: 'Crashed!', action: 'Try again' },
  complete: { title: 'All rings cleared', action: 'Play again' },
};

export const Menu = () => {
  const phase = useGameStore((s) => s.phase);
  const setPhase = useGameStore((s) => s.setPhase);

  if (phase === 'playing') return null;
  const { title, action } = TITLES[phase];

  return (
    <Box
      sx={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(10px)',
        borderRadius: '1rem',
      }}
      textAlign='center'
    >
      <Box display='flex' flexDirection='column' p={2}>
        <Typography sx={{ fontSize: '28px', color: 'white' }} variant='h6' p={2}>
          {title}
        </Typography>
        <Box display='flex' alignSelf='center'>
          <Button size='large' variant='contained' onClick={() => setPhase('playing')}>
            {action}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};
