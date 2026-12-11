import { FormControlLabel, Switch } from '@mui/material';
import useGameStore from '../../store/store';
import type { Settings } from '../../store/settings';
import { MenuScreen } from './MenuScreen';

const OPTIONS: { key: keyof Settings; label: string }[] = [
  { key: 'music', label: 'Music' },
  { key: 'sound', label: 'Sound effects' },
  { key: 'invertPitch', label: 'Invert pitch (W pulls the nose up)' },
  { key: 'motionBlur', label: 'Motion blur on turbo' },
];

export function SettingsPanel({ onBack }: { onBack: () => void }) {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  return (
    <MenuScreen title='Settings' actions={[{ label: 'Back', onClick: onBack, primary: true }]}>
      {OPTIONS.map(({ key, label }) => (
        <FormControlLabel
          key={key}
          sx={{ justifyContent: 'space-between', ml: 0, textAlign: 'left' }}
          labelPlacement='start'
          label={label}
          control={<Switch checked={settings[key]} onChange={(_, checked) => updateSettings({ [key]: checked })} />}
        />
      ))}
    </MenuScreen>
  );
}
