import { Box } from '@mui/material';

/** A keyboard key drawn in CSS (replaces the old key images). */
export function Keycap({ label, wide = false }: { label: string; wide?: boolean }) {
  return (
    <Box
      component='span'
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: wide ? 56 : 24,
        height: 24,
        px: 0.75,
        borderRadius: '6px',
        border: '1px solid rgba(255,255,255,0.5)',
        borderBottomWidth: '3px',
        backgroundColor: 'rgba(20, 30, 45, 0.55)',
        color: 'white',
        fontSize: '12px',
        fontWeight: 600,
        fontFamily: 'system-ui, sans-serif',
        lineHeight: 1,
      }}
    >
      {label}
    </Box>
  );
}
