import type { ReactNode } from 'react';
import { Box, Link, Typography } from '@mui/material';
import { MenuScreen } from './MenuScreen';

const linkStyle = { color: '#ffe08a' };

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link sx={linkStyle} href={href} target='_blank' rel='noreferrer'>
      {children}
    </Link>
  );
}

/** One short credit line, set small so the credits read as a list rather than a paragraph. */
function Credit({ children }: { children: ReactNode }) {
  return (
    <Typography component='li' variant='caption' sx={{ opacity: 0.85 }}>
      {children}
    </Typography>
  );
}

/** What the game is, and credits (the CC-BY assets require attribution). */
export function AboutPanel({ onBack }: { onBack: () => void }) {
  return (
    <MenuScreen title='About' actions={[{ label: 'Back', onClick: onBack, primary: true }]}>
      <Typography variant='body2' sx={{ textAlign: 'left' }}>
        A silly little flying game. Fly through rings for time, shoot things for points, try not to hit a mountain.
      </Typography>
      <Box sx={{ textAlign: 'left' }}>
        <Typography variant='overline' sx={{ opacity: 0.85 }}>
          Credits
        </Typography>
        <Box component='ul' sx={{ m: 0, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 0.25 }}>
          <Credit>
            P-51 Mustang by{' '}
            <ExternalLink href='https://sketchfab.com/3d-models/p-51-mustang-36f0f3e71d2a4c18b479db1ae8f9e7a7'>UlissesVinicios</ExternalLink>,{' '}
            <ExternalLink href='http://creativecommons.org/licenses/by/4.0/'>CC BY 4.0</ExternalLink>
          </Credit>
          <Credit>
            Icy Terrain by{' '}
            <ExternalLink href='https://sketchfab.com/3d-models/icy-terrain-export-463eef961fc643358a1929bec9f0f18f'>josevega</ExternalLink>,{' '}
            <ExternalLink href='http://creativecommons.org/licenses/by/4.0/'>CC BY 4.0</ExternalLink>
          </Credit>
          <Credit>Targets made in Blender</Credit>
          <Credit>
            Music: The Arplands by{' '}
            <ExternalLink href='https://opengameart.org/content/the-arplands'>LordZintick</ExternalLink>, CC0
          </Credit>
          <Credit>
            Engine:{' '}
            <ExternalLink href='https://opengameart.org/content/airplane-prop-loop'>Airplane prop loop</ExternalLink> by AntumDeluge,
            from a recording by jakobthiesen, <ExternalLink href='https://creativecommons.org/licenses/by/3.0/'>CC BY 3.0</ExternalLink>
          </Credit>
          <Credit>Sound effects synthesised in the browser</Credit>
          <Credit>Built with React, three.js and React Three Fiber</Credit>
        </Box>
      </Box>
    </MenuScreen>
  );
}
