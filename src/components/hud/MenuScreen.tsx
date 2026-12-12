import type { MouseEvent, ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { HUD_CYAN, hudDigits, hudPanel } from './hudStyle';
import { useUiScale } from './useUiScale';

export interface MenuAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}

const buttonBase: SxProps<Theme> = {
  ...hudDigits,
  fontSize: 17,
  letterSpacing: '0.08em',
  borderRadius: '8px',
  transition: 'transform 0.1s, box-shadow 0.1s, background-color 0.1s',
  '&:hover': { transform: 'scale(1.03)' },
};

/** The main button: solid cyan with dark text and a glow. */
const primaryButton: SxProps<Theme> = {
  ...buttonBase,
  color: '#06263a',
  textShadow: 'none',
  backgroundColor: HUD_CYAN,
  boxShadow: '0 0 14px rgba(56, 232, 255, 0.6)',
  '&:hover': { transform: 'scale(1.03)', backgroundColor: '#7af0ff', boxShadow: '0 0 20px rgba(56, 232, 255, 0.9)' },
  '&.Mui-disabled': { color: 'rgba(6, 38, 58, 0.6)', backgroundColor: 'rgba(56, 232, 255, 0.4)' },
};

/** The other buttons: cyan outline that fills faintly on hover. */
const secondaryButton: SxProps<Theme> = {
  ...buttonBase,
  color: 'white',
  borderColor: 'rgba(56, 232, 255, 0.55)',
  '&:hover': { transform: 'scale(1.03)', borderColor: HUD_CYAN, backgroundColor: 'rgba(56, 232, 255, 0.15)' },
};

/** A centred HUD-style panel with a title, any content, and a column of buttons. */
export function MenuScreen({ title, children, actions }: { title: string; children?: ReactNode; actions: MenuAction[] }) {
  // Blur after clicking, so Space (fire) can't press the button again later.
  const { menu } = useUiScale();
  const handle = (action: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    action();
    e.currentTarget.blur();
  };
  return (
    <Box
      // Marks the open menu for controller navigation (useGamepadMenu).
      data-menu
      sx={{
        ...hudPanel,
        borderRadius: '16px',
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 340,
        maxWidth: '90vw',
        zoom: menu,
        // Phones in landscape are short: scroll rather than spill off the screen. Zoom scales this
        // height too, so it's divided back out.
        maxHeight: `calc(92dvh / ${menu})`,
        overflowY: 'auto',
        touchAction: 'pan-y',
        textAlign: 'center',
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        gap: 1.5,
      }}
    >
      <Typography sx={{ ...hudDigits, fontSize: 36, textTransform: 'uppercase', textShadow: '0 0 14px rgba(56, 232, 255, 0.8), 0 2px 0 rgba(0, 0, 0, 0.45)' }}>
        {title}
      </Typography>
      {children}
      {actions.map(({ label, onClick, primary, disabled }) => (
        <Button key={label} size='large' disabled={disabled} variant={primary ? 'contained' : 'outlined'} onClick={handle(onClick)} sx={primary ? primaryButton : secondaryButton}>
          {label}
        </Button>
      ))}
    </Box>
  );
}
