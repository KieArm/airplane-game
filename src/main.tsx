import { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { isMobile } from 'react-device-detect';
import { Box, Typography } from '@mui/material';
import { Canvas } from '@react-three/fiber';
import App from './App.jsx';
import './index.css';
import { Hud } from './components/hud/Hud';
import { Menu } from './components/hud/Menu';
import { devShotName } from './dev/devShot';

const showOverlay = devShotName() === null;

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <>
    {isMobile ? (
      <Box display='flex' justifyContent='center' alignItems='center' height='100%' width='100%'>
        <Box m={2} textAlign='center'>
          <Typography variant='caption' style={{ color: 'white', display: 'inline-block', whiteSpace: 'pre-line' }}>
            This demo is not available on mobiles. Please visit the desktop site.
          </Typography>
        </Box>
      </Box>
    ) : (
      <>
        {/* Capped below 2x: on high-DPI screens the extra pixels cost far more than they show. */}
        <Canvas shadows dpr={[1, 1.5]}>
          <Suspense fallback={null}>
            <App />
          </Suspense>
        </Canvas>
        {showOverlay && <Hud />}
        {showOverlay && <Menu />}
      </>
    )}
  </>
);
