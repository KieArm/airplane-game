import { useState } from 'react';
import { Typography } from '@mui/material';
import useGameStore from '../../store/store';
import type { MenuAction } from './MenuScreen';
import { MenuScreen } from './MenuScreen';
import { SettingsPanel } from './SettingsPanel';
import { AboutPanel } from './AboutPanel';
import { Keycap } from './Keycap';
import { isTouchDevice } from '../../input/device';
import { shareScore } from '../../game/share';
import { useGamepadMenu } from './useGamepadMenu';

type SubScreen = 'main' | 'settings' | 'about';

const SHARE_LABEL = 'Share score';

/** A keyboard shortcut for the screen's main button. Not shown on touch devices. */
function KeyHint({ keys }: { keys: string }) {
  if (isTouchDevice) return null;
  return (
    <Typography variant='caption' sx={{ opacity: 0.8 }}>
      Keyboard: <Keycap label={keys} wide={keys.length > 1} />
    </Typography>
  );
}

/** The title screen, pause menu and results screen, each with Settings and About. */
export const Menu = () => {
  const phase = useGameStore((s) => s.phase);
  const startRun = useGameStore((s) => s.startRun);
  const togglePause = useGameStore((s) => s.togglePause);
  const setPhase = useGameStore((s) => s.setPhase);
  const score = useGameStore((s) => s.score);
  const best = useGameStore((s) => s.best);
  const newBest = useGameStore((s) => s.newBest);
  const seed = useGameStore((s) => s.seed);
  const worldReady = useGameStore((s) => s.worldReady);
  const [screen, setScreen] = useState<SubScreen>('main');
  const [shareLabel, setShareLabel] = useState(SHARE_LABEL);
  const [shownPhase, setShownPhase] = useState(phase);
  useGamepadMenu();

  // A new phase opens on its main screen (reset during render, as React recommends over an effect).
  if (phase !== shownPhase) {
    setShownPhase(phase);
    setScreen('main');
    setShareLabel(SHARE_LABEL);
  }

  const share = () => {
    void shareScore(score, seed).then((result) => {
      if (result === 'copied') setShareLabel('Link copied');
      if (result === 'failed') setShareLabel("Couldn't share");
    });
  };

  if (phase === 'playing') return null;
  const back = () => setScreen('main');
  if (screen === 'settings') return <SettingsPanel onBack={back} />;
  if (screen === 'about') return <AboutPanel onBack={back} />;

  const extras: MenuAction[] = [
    { label: 'Settings', onClick: () => setScreen('settings') },
    { label: 'About', onClick: () => setScreen('about') },
  ];

  if (phase === 'paused') {
    return (
      <MenuScreen
        title='Paused'
        actions={[
          { label: 'Resume', onClick: togglePause, primary: true },
          { label: 'Restart', onClick: startRun },
          ...extras,
          { label: 'Quit to title', onClick: () => setPhase('menu') },
        ]}
      >
        <KeyHint keys='Esc' />
      </MenuScreen>
    );
  }

  if (phase === 'crashed' || phase === 'timeUp') {
    return (
      <MenuScreen
        title={phase === 'crashed' ? 'Crashed!' : "Time's up!"}
        actions={[
          { label: 'Play again', onClick: startRun, primary: true },
          { label: shareLabel, onClick: share },
          { label: 'Title screen', onClick: () => setPhase('menu') },
        ]}
      >
        <Typography sx={{ fontSize: 22 }}>{score.toLocaleString()} points</Typography>
        <Typography variant='body2'>{newBest ? 'New best!' : `Best: ${best.toLocaleString()}`}</Typography>
        <KeyHint keys='R' />
      </MenuScreen>
    );
  }

  return (
    <MenuScreen title='Airplane Game' actions={[{ label: worldReady ? 'Start' : 'Loading…', onClick: startRun, primary: true, disabled: !worldReady }, ...extras]}>
      <Typography variant='body2' sx={{ opacity: 0.9 }}>
        Fly through rings for time, shoot balloons and blimps for points. Chain them for a combo.
      </Typography>
      <Typography variant='caption' sx={{ opacity: 0.8 }}>
        Course: {seed}
        {best > 0 && ` · Best: ${best.toLocaleString()}`}
      </Typography>
      <KeyHint keys='Enter' />
    </MenuScreen>
  );
};
