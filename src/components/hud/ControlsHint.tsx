import { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { gamepadConnected } from '../../input/gamepad';
import { ControllerDiagram } from './ControllerDiagram';
import { Keycap } from './Keycap';
import { hudLabel, hudPanel } from './hudStyle';

interface Control {
  action: string;
  keys: { label: string; wide?: boolean }[];
}

const CONTROLS: Control[] = [
  { action: 'Pitch', keys: [{ label: 'W' }, { label: 'S' }] },
  { action: 'Roll', keys: [{ label: 'A' }, { label: 'D' }] },
  { action: 'Yaw', keys: [{ label: 'Q' }, { label: 'E' }] },
  { action: 'Fire', keys: [{ label: 'Space', wide: true }] },
  { action: 'Turbo', keys: [{ label: 'Shift', wide: true }] },
  { action: 'Brake', keys: [{ label: 'X' }] },
  { action: 'Restart', keys: [{ label: 'R' }] },
  { action: 'Pause', keys: [{ label: 'Esc', wide: true }] },
];

const GAMEPAD_HINT = 'Connect a controller and press a button to see its layout here';

/** Whether a controller is connected, kept up to date as pads come and go. */
function useGamepadConnected(): boolean {
  const [connected, setConnected] = useState(gamepadConnected);
  useEffect(() => {
    const update = () => setConnected(gamepadConnected());
    window.addEventListener('gamepadconnected', update);
    window.addEventListener('gamepaddisconnected', update);
    return () => {
      window.removeEventListener('gamepadconnected', update);
      window.removeEventListener('gamepaddisconnected', update);
    };
  }, []);
  return connected;
}

function KeyboardControls() {
  return (
    <>
      {/* Two rows of four, to fit the corner beside the speedometer. */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, auto)', columnGap: 2, rowGap: 1 }}>
        {CONTROLS.map(({ action, keys }) => (
          <Box key={action} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
            <Typography sx={hudLabel}>{action}</Typography>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              {keys.map((key) => (
                <Keycap key={key.label} {...key} />
              ))}
            </Box>
          </Box>
        ))}
      </Box>
      <Typography variant='caption' sx={{ opacity: 0.8, maxWidth: 300, textAlign: 'center', lineHeight: 1.3 }}>
        {GAMEPAD_HINT}
      </Typography>
    </>
  );
}

/** The controls, bottom left: the controller's layout if one is connected, otherwise the keys. */
export function ControlsHint() {
  const pad = useGamepadConnected();
  return (
    <Box
      sx={{
        ...hudPanel,
        position: 'absolute',
        bottom: 16,
        left: 16,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.75,
        px: 2,
        py: 1,
        pointerEvents: 'none',
      }}
    >
      {pad ? <ControllerDiagram /> : <KeyboardControls />}
    </Box>
  );
}
