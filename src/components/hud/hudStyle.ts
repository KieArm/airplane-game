import type { SxProps, Theme } from '@mui/material';

// The in-flight HUD's arcade look: dark frosted panels with a cyan edge (readable against bright
// sky and snow, unlike the menus' white glass) and heavy italic numbers.

export const HUD_CYAN = '#38e8ff';
export const HUD_GOLD = '#ffd34d';
export const HUD_RED = '#ff5a4e';

/** A dark frosted panel with a thin cyan edge and a faint glow. */
export const hudPanel: SxProps<Theme> = {
  backgroundColor: 'rgba(8, 20, 38, 0.55)',
  backdropFilter: 'blur(8px)',
  border: '1px solid rgba(56, 232, 255, 0.45)',
  boxShadow: '0 0 12px rgba(56, 232, 255, 0.25), inset 0 0 12px rgba(56, 232, 255, 0.12)',
  borderRadius: '10px',
  color: 'white',
};

/** Heavy italic numbers with fixed-width digits, so values don't jitter as they change. */
export const hudDigits: SxProps<Theme> = {
  fontFamily: '"Segoe UI", system-ui, sans-serif',
  fontWeight: 900,
  fontStyle: 'italic',
  fontVariantNumeric: 'tabular-nums',
  lineHeight: 1,
  textShadow: '0 2px 0 rgba(0, 0, 0, 0.45)',
};

/** Small spaced-out capitals for labels. */
export const hudLabel: SxProps<Theme> = {
  fontFamily: '"Segoe UI", system-ui, sans-serif',
  fontSize: 11,
  fontWeight: 800,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: 'rgba(168, 244, 255, 0.85)',
  lineHeight: 1.2,
};
