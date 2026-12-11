import type { MouseEvent } from 'react';
import { Box, Button, Typography } from '@mui/material';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import MusicOffIcon from '@mui/icons-material/MusicOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import useGameStore from '../../store/store';
import { ControlsHint } from './ControlsHint';
import { glassPanel } from './glass';

/** Seconds left at which the clock turns red. */
const LOW_TIME = 10;

function Readout({ label, value, emphasis = false, warn = false }: { label: string; value: string; emphasis?: boolean; warn?: boolean }) {
  return (
    <Box display='flex' flexDirection='column' alignItems='center' minWidth={64}>
      <Typography variant='overline' lineHeight={1.4}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: emphasis ? 30 : 20, fontWeight: emphasis ? 700 : 500, color: warn ? '#ff6b5e' : 'inherit', lineHeight: 1.1 }}>
        {value}
      </Typography>
    </Box>
  );
}

function SoundToggles() {
  const music = useGameStore((s) => s.music);
  const setMusic = useGameStore((s) => s.setMusic);
  const sound = useGameStore((s) => s.sound);
  const setSound = useGameStore((s) => s.setSound);
  // Blur after clicking, so a focused button can't steal Space from the guns.
  const toggleMusic = (e: MouseEvent<HTMLButtonElement>) => {
    setMusic(!music);
    e.currentTarget.blur();
  };
  const toggleSound = (e: MouseEvent<HTMLButtonElement>) => {
    setSound(!sound);
    e.currentTarget.blur();
  };
  return (
    <Box sx={{ position: 'absolute', top: '1%', right: '1%' }} display='flex' flexDirection='column'>
      <Button onClick={toggleMusic} aria-label='Toggle music'>
        {music ? <MusicNoteIcon fontSize='small' sx={{ color: 'white' }} /> : <MusicOffIcon fontSize='small' sx={{ color: 'white' }} />}
      </Button>
      <Button onClick={toggleSound} aria-label='Toggle sound'>
        {sound ? <VolumeUpIcon fontSize='small' sx={{ color: 'white' }} /> : <VolumeOffIcon fontSize='small' sx={{ color: 'white' }} />}
      </Button>
    </Box>
  );
}

function FlightReadouts() {
  const timeLeft = useGameStore((s) => s.timeLeft);
  const score = useGameStore((s) => s.score);
  const multiplier = useGameStore((s) => s.multiplier);
  const ringDistance = useGameStore((s) => s.ringDistance);
  const airspeed = useGameStore((s) => s.airspeed);
  return (
    <Box sx={{ ...glassPanel, position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)' }} display='flex' gap={2} px={2.5} py={1}>
      <Readout label='Score' value={score.toLocaleString()} />
      <Readout label='Combo' value={`x${multiplier}`} />
      <Readout label='Time' value={String(timeLeft)} emphasis warn={timeLeft <= LOW_TIME} />
      <Readout label='Ring' value={`${ringDistance} m`} />
      <Readout label='km/h' value={String(airspeed)} />
    </Box>
  );
}

export const Hud = () => {
  const playing = useGameStore((s) => s.phase === 'playing');
  const outOfBounds = useGameStore((s) => s.outOfBounds && s.phase === 'playing');
  return (
    <>
      <SoundToggles />
      {playing && <FlightReadouts />}
      <ControlsHint />
      {outOfBounds && (
        <Box sx={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%, -50%)' }}>
          <Typography sx={{ color: 'white', fontSize: '24px', textShadow: '0 0 8px rgba(0,0,0,0.6)' }}>Turn back!</Typography>
        </Box>
      )}
    </>
  );
};
