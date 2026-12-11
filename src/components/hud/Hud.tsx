import type { MouseEvent } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import PauseIcon from '@mui/icons-material/Pause';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import MusicOffIcon from '@mui/icons-material/MusicOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import useGameStore from '../../store/store';
import { ControlsHint } from './ControlsHint';
import { RingMarker } from './RingMarker';
import { TouchControls } from './TouchControls';
import { FpsCounter } from './FpsCounter';
import { isTouchDevice } from '../../input/device';
import { glassPanel } from './glass';

/** Seconds left at which the clock turns red. */
const LOW_TIME = 10;

interface ReadoutProps {
  label: string;
  value: string;
  emphasis?: boolean;
  warn?: boolean;
}

function Readout({ label, value, emphasis = false, warn = false }: ReadoutProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 64 }}>
      <Typography variant='overline' sx={{ lineHeight: 1.4 }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: emphasis ? 30 : 20, fontWeight: emphasis ? 700 : 500, color: warn ? '#ff6b5e' : 'inherit', lineHeight: 1.1 }}>
        {value}
      </Typography>
    </Box>
  );
}

/** Pause and quick sound toggles. Buttons blur after a click so they can't steal Space from the guns. */
function CornerButtons() {
  const inRun = useGameStore((s) => s.phase === 'playing');
  const music = useGameStore((s) => s.settings.music);
  const sound = useGameStore((s) => s.settings.sound);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const togglePause = useGameStore((s) => s.togglePause);

  const blurAfter = (action: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    action();
    e.currentTarget.blur();
  };
  const iconStyle = { color: 'white' };

  return (
    <Box sx={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 0.5 }}>
      {inRun && (
        <IconButton onClick={blurAfter(togglePause)} aria-label='Pause'>
          <PauseIcon sx={iconStyle} />
        </IconButton>
      )}
      <IconButton onClick={blurAfter(() => updateSettings({ music: !music }))} aria-label='Toggle music'>
        {music ? <MusicNoteIcon sx={iconStyle} /> : <MusicOffIcon sx={iconStyle} />}
      </IconButton>
      <IconButton onClick={blurAfter(() => updateSettings({ sound: !sound }))} aria-label='Toggle sound'>
        {sound ? <VolumeUpIcon sx={iconStyle} /> : <VolumeOffIcon sx={iconStyle} />}
      </IconButton>
    </Box>
  );
}

function FlightReadouts() {
  const timeLeft = useGameStore((s) => s.timeLeft);
  const score = useGameStore((s) => s.score);
  const multiplier = useGameStore((s) => s.multiplier);
  const airspeed = useGameStore((s) => s.airspeed);
  return (
    <Box
      sx={{ ...glassPanel, position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 2, px: 2.5, py: 1 }}
    >
      <Readout label='Score' value={score.toLocaleString()} />
      <Readout label='Combo' value={`x${multiplier}`} />
      <Readout label='Time' value={String(timeLeft)} emphasis warn={timeLeft <= LOW_TIME} />
      <Readout label='km/h' value={String(airspeed)} />
    </Box>
  );
}

export const Hud = () => {
  const phase = useGameStore((s) => s.phase);
  const outOfBounds = useGameStore((s) => s.outOfBounds && s.phase === 'playing');
  const inRun = phase === 'playing' || phase === 'paused';
  return (
    <>
      <FpsCounter />
      <CornerButtons />
      {inRun && <FlightReadouts />}
      <RingMarker />
      {isTouchDevice && <TouchControls />}
      {!isTouchDevice && phase !== 'playing' && <ControlsHint />}
      {outOfBounds && (
        <Box sx={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%, -50%)' }}>
          <Typography sx={{ color: 'white', fontSize: '24px', textShadow: '0 0 8px rgba(0,0,0,0.6)' }}>Turn back!</Typography>
        </Box>
      )}
    </>
  );
};
