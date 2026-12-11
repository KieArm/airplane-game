import type { MouseEvent, ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { glassPanel } from './glass';

export interface MenuAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}

/** A centred glass panel with a title, any content, and a column of buttons. */
export function MenuScreen({ title, children, actions }: { title: string; children?: ReactNode; actions: MenuAction[] }) {
  // Blur after clicking, so Space (fire) can't press the button again later.
  const handle = (action: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
    action();
    e.currentTarget.blur();
  };
  return (
    <Box
      sx={{
        ...glassPanel,
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 340,
        maxWidth: '90vw',
        // Phones in landscape are short: scroll rather than spill off the screen.
        maxHeight: '92dvh',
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
      <Typography sx={{ fontSize: 30, fontWeight: 600 }}>{title}</Typography>
      {children}
      {actions.map(({ label, onClick, primary, disabled }) => (
        <Button key={label} size='large' disabled={disabled} variant={primary ? 'contained' : 'outlined'} onClick={handle(onClick)} sx={primary ? undefined : { color: 'white', borderColor: 'rgba(255,255,255,0.5)' }}>
          {label}
        </Button>
      ))}
    </Box>
  );
}
