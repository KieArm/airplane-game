import type { MouseEvent } from 'react';
import { Box, Divider, IconButton, Typography } from '@mui/material';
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
import { ScoreBoard } from './ScoreBoard';
import { Speedometer } from './Speedometer';
import { isTouchDevice } from '../../input/device';
import { hudPanel } from './hudStyle';
import { useUiScale } from './useUiScale';

/**
 * FPS, pause and quick sound toggles, top right. Buttons blur after a click so they can't steal
 * Space from the guns.
 */
function CornerButtons() {
  const inRun = useGameStore((s) => s.phase === 'playing');
  const music = useGameStore((s) => s.settings.music);
  const sound = useGameStore((s) => s.settings.sound);
  const showFps = useGameStore((s) => s.settings.showFps);
  const { hud } = useUiScale();
  const updateSettings = useGameStore((s) => s.updateSettings);
  const togglePause = useGameStore((s) => s.togglePause);

  const blurAfter = (action: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    action();
    e.currentTarget.blur();
  };
  const iconStyle = { color: 'white' };

  return (
    <Box sx={{ ...hudPanel, position: 'absolute', top: 12, right: 12, display: 'flex', alignItems: 'center', gap: 0.25, px: 0.5, zoom: hud }}>
      {showFps && (
        <>
          <FpsCounter />
          <Divider orientation='vertical' flexItem sx={{ borderColor: 'rgba(56, 232, 255, 0.35)', my: 1 }} />
        </>
      )}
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

export const Hud = () => {
  const phase = useGameStore((s) => s.phase);
  const outOfBounds = useGameStore((s) => s.outOfBounds && s.phase === 'playing');
  const inRun = phase === 'playing' || phase === 'paused';
  const controlsInFlight = useGameStore((s) => s.settings.controlsInFlight);
  const showControls = !isTouchDevice && (phase !== 'playing' || controlsInFlight);
  const { hud } = useUiScale();
  return (
    <>
      <CornerButtons />
      {inRun && <ScoreBoard />}
      {phase === 'playing' && (
        // Phones keep the bottom corners for the stick and buttons, so the dial goes top left there.
        <Box sx={{ zoom: hud, ...(isTouchDevice ? { position: 'absolute', top: 12, left: 12 } : { position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)' }) }}>
          <Speedometer />
        </Box>
      )}
      <RingMarker />
      {isTouchDevice && <TouchControls />}
      {showControls && <ControlsHint />}
      {outOfBounds && (
        <Box sx={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%, -50%)', zoom: hud }}>
          <Typography sx={{ color: 'white', fontSize: '24px', textShadow: '0 0 8px rgba(0,0,0,0.6)' }}>Turn back!</Typography>
        </Box>
      )}
    </>
  );
};
