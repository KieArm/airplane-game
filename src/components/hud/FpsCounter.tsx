import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';

/** How often the reading updates, ms. */
const SAMPLE_PERIOD = 500;

/**
 * Frames per second, top left. Counts the browser's animation frames, which the 3D view renders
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
      sx={{
        position: 'absolute',
        top: 8,
        left: 8,
        color: 'white',
        fontSize: 12,
        fontFamily: 'monospace',
        textShadow: '0 0 4px rgba(0, 0, 0, 0.7)',
        pointerEvents: 'none',
      }}
    />
  );
}
