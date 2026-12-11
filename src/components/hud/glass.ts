import type { SxProps, Theme } from '@mui/material';

/** The frosted-glass panel style shared by the HUD and menus. */
export const glassPanel: SxProps<Theme> = {
  backgroundColor: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(10px)',
  borderRadius: '1rem',
  color: 'white',
};
