import ReactDOM from 'react-dom/client';
import './index.css';
import { GameCanvas } from './components/GameCanvas';
import { Hud } from './components/hud/Hud';
import { Menu } from './components/hud/Menu';
import { RotatePrompt } from './components/hud/RotatePrompt';
import { devShotName } from './dev/devShot';
import { startIslandBuild } from './components/islandAssets';

const showOverlay = devShotName() === null;

// The island builds in a worker; starting it before the first render lets it run while the
// models and sounds download.
void startIslandBuild();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <>
    <GameCanvas />
    {showOverlay && <Hud />}
    {showOverlay && <Menu />}
    {showOverlay && <RotatePrompt />}
  </>
);

// The HTML splash (index.html) covers the page until the game's own menu has rendered.
requestAnimationFrame(() => {
  const splash = document.getElementById('splash');
  if (!splash) return;
  splash.classList.add('done');
  splash.addEventListener('transitionend', () => splash.remove(), { once: true });
});
