import { Box, FormControlLabel, Switch, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import useGameStore from '../../store/store';
import type { Quality, Settings } from '../../store/settings';
import { MenuScreen } from './MenuScreen';
import { HUD_CYAN } from './hudStyle';

/** Switches and choices in the HUD's cyan rather than the theme's blue. */
const cyanSwitch = {
  '& .MuiSwitch-switchBase.Mui-checked': { color: HUD_CYAN },
  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: HUD_CYAN },
};
const cyanToggle = {
  color: 'white',
  px: 1.5,
  borderColor: 'rgba(56, 232, 255, 0.4)',
  '&.Mui-selected, &.Mui-selected:hover': { color: '#06263a', backgroundColor: HUD_CYAN, fontWeight: 800 },
};

type SwitchKey = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

const SWITCHES: { key: SwitchKey; label: string }[] = [
  { key: 'music', label: 'Music' },
  { key: 'sound', label: 'Sound effects' },
  { key: 'invertPitch', label: 'Invert pitch (up pulls the nose up)' },
  { key: 'motionBlur', label: 'Motion blur on turbo' },
  { key: 'ghost', label: 'Ghost of your best run' },
  { key: 'showFps', label: 'Show FPS' },
  { key: 'controlsInFlight', label: 'Show controls while flying' },
];

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Choice<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <Typography>{label}</Typography>
      <ToggleButtonGroup exclusive size='small' value={value} onChange={(_, next: T | null) => next && onChange(next)}>
        {options.map((option) => (
          <ToggleButton key={option.value} value={option.value} sx={cyanToggle}>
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

  return (
    <MenuScreen title='Settings' actions={[{ label: 'Back', onClick: onBack, primary: true }]}>
      {SWITCHES.map(({ key, label }) => (
        <FormControlLabel
          key={key}
          sx={{ justifyContent: 'space-between', ml: 0, textAlign: 'left' }}
          labelPlacement='start'
          label={label}
          control={<Switch sx={cyanSwitch} checked={settings[key]} onChange={(_, checked) => updateSettings({ [key]: checked })} />}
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
    </MenuScreen>
  );
}
