import ReactDOM from 'react-dom/client';
import './index.css';
import { GameCanvas } from './components/GameCanvas';
import { Hud } from './components/hud/Hud';
import { Menu } from './components/hud/Menu';
import { RotatePrompt } from './components/hud/RotatePrompt';
import { devShotName } from './dev/devShot';

const showOverlay = devShotName() === null;

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <>
    <GameCanvas />
    {showOverlay && <Hud />}
    {showOverlay && <Menu />}
    {showOverlay && <RotatePrompt />}
  </>
);
