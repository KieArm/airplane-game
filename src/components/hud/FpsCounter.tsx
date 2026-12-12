import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { HUD_CYAN, hudDigits } from './hudStyle';

/** How often the reading updates, ms. */
const SAMPLE_PERIOD = 500;

/**
 * Frames per second, for the HUD's top-right panel. Counts the browser's animation frames, which the 3D view renders
 * on, and writes the text directly so the counter never re-renders React itself.
 */
export function FpsCounter() {
  const label = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    let request = 0;
    const tick = (now: number) => {
      frames++;
      if (now - since >= SAMPLE_PERIOD) {
        if (label.current) label.current.textContent = `${Math.round((frames * 1000) / (now - since))} FPS`;
        frames = 0;
        since = now;
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, []);

  return (
    <Box
      ref={label}
      sx={{ ...hudDigits, fontStyle: 'normal', fontWeight: 800, fontSize: 13, color: HUD_CYAN, minWidth: 56, textAlign: 'center', pointerEvents: 'none' }}
    />
  );
}
