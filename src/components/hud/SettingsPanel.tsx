import { useState } from 'react';
import { Box, FormControlLabel, Switch, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import type { Quality, Settings, Steering } from '../../store/settings';
import { isTouchDevice } from '../../input/device';
import { disableTilt, enableTilt } from '../../input/tilt';
import { MenuScreen } from './MenuScreen';

type SwitchKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

const SWITCHES: { key: SwitchKey; label: string }[] = [
  { key: 'music', label: 'Music' },
  { key: 'sound', label: 'Sound effects' },
  { key: 'invertPitch', label: 'Invert pitch (up pulls the nose up)' },
  { key: 'motionBlur', label: 'Motion blur on turbo' },
];

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Choice<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) {
  return (
    <Box display='flex' justifyContent='space-between' alignItems='center'>
      <Typography>{label}</Typography>
      <ToggleButtonGroup exclusive size='small' value={value} onChange={(_, next: T | null) => next && onChange(next)}>
        {options.map((option) => (
          <ToggleButton key={option.value} value={option.value} sx={{ color: 'white', px: 1.5 }}>
            {option.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}

export function SettingsPanel({ onBack }: { onBack: () => void }) {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const [tiltUnavailable, setTiltUnavailable] = useState(false);

  const changeSteering = async (steering: Steering) => {
    setTiltUnavailable(false);
    if (steering === 'stick') {
      disableTilt();
      updateSettings({ steering });
      return;
    }
    // Runs from the tap, which iOS requires before it will ask for motion access.
    if (await enableTilt()) updateSettings({ steering });
    else setTiltUnavailable(true);
  };

  return (
    <MenuScreen title='Settings' actions={[{ label: 'Back', onClick: onBack, primary: true }]}>
      {SWITCHES.map(({ key, label }) => (
        <FormControlLabel
          key={key}
          sx={{ justifyContent: 'space-between', ml: 0, textAlign: 'left' }}
          labelPlacement='start'
          label={label}
          control={<Switch checked={settings[key]} onChange={(_, checked) => updateSettings({ [key]: checked })} />}
        />
      ))}
      <Choice<Quality>
        label='Graphics'
        value={settings.quality}
        options={[
          { value: 'high', label: 'High' },
          { value: 'low', label: 'Low' },
        ]}
        onChange={(quality) => updateSettings({ quality })}
      />
      {isTouchDevice && (
        <Choice<Steering>
          label='Steering'
          value={settings.steering}
          options={[
            { value: 'stick', label: 'Stick' },
            { value: 'tilt', label: 'Tilt' },
          ]}
          onChange={(steering) => void changeSteering(steering)}
        />
      )}
      {tiltUnavailable && (
        <Typography variant='caption' sx={{ opacity: 0.85 }}>
          Tilt needs motion access, which was refused or isn&apos;t available here.
        </Typography>
      )}
    </MenuScreen>
  );
}
