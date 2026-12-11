import { Link, Typography } from '@mui/material';
import { MenuScreen } from './MenuScreen';

const linkStyle = { color: '#ffe08a' };

/** What the game is, and credits (the CC-BY assets require attribution). */
export function AboutPanel({ onBack }: { onBack: () => void }) {
  return (
    <MenuScreen title='About' actions={[{ label: 'Back', onClick: onBack, primary: true }]}>
      <Typography variant='body2' textAlign='left'>
        A silly little flying game. Fly through rings for time, shoot things for points, try not to hit a mountain.
      </Typography>
      <Typography variant='body2' textAlign='left'>
        Built with React, three.js and React Three Fiber.
      </Typography>
      <Typography variant='body2' textAlign='left'>
        P-51 Mustang model by{' '}
        <Link sx={linkStyle} href='https://sketchfab.com/3d-models/p-51-mustang-36f0f3e71d2a4c18b479db1ae8f9e7a7' target='_blank' rel='noreferrer'>
          UlissesVinicios
        </Link>{' '}
        and Icy Terrain by{' '}
        <Link sx={linkStyle} href='https://sketchfab.com/3d-models/icy-terrain-export-463eef961fc643358a1929bec9f0f18f' target='_blank' rel='noreferrer'>
          josevega
        </Link>
        , both{' '}
        <Link sx={linkStyle} href='http://creativecommons.org/licenses/by/4.0/' target='_blank' rel='noreferrer'>
          CC BY 4.0
        </Link>
        . Targets made in Blender. Music and engine sound from free online libraries; sound effects are synthesised in the browser.
      </Typography>
    </MenuScreen>
  );
}
