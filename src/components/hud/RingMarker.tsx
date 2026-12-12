import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { setRingMarkerElements } from '../../ui/ringMarker';
import { useUiScale } from './useUiScale';

/**
 * A cyan diamond over the active ring with its distance. When the ring is off-screen it sticks
 * to the screen edge, with an arrow pointing the way. Positioned by RingMarkerTracker each frame.
 */
export function RingMarker() {
  const root = useRef<HTMLDivElement>(null);
  const arrow = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const { hud } = useUiScale();

  useEffect(() => {
    if (!root.current || !arrow.current || !label.current) return;
    setRingMarkerElements({ root: root.current, arrow: arrow.current, label: label.current });
    return () => setRingMarkerElements(null);
  }, []);

  return (
    <Box ref={root} sx={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', display: 'none', willChange: 'transform' }}>
      <Box sx={{ position: 'absolute', transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', zoom: hud }}>
        <Box
          sx={{
            width: 18,
            height: 18,
            transform: 'rotate(45deg)',
            border: '3px solid #38e8ff',
            boxShadow: '0 0 8px rgba(56, 232, 255, 0.9)',
          }}
        />
        <Box
          ref={label}
          sx={{ mt: 1, color: '#a8f4ff', whiteSpace: 'nowrap', fontSize: 13, fontWeight: 700, fontFamily: 'system-ui, sans-serif', textShadow: '0 0 4px rgba(0,0,0,0.8)' }}
        />
      </Box>
      <Box
        ref={arrow}
        sx={{
          position: 'absolute',
          width: 0,
          height: 0,
          borderTop: '10px solid transparent',
          borderBottom: '10px solid transparent',
          borderLeft: '16px solid #38e8ff',
          transform: 'translate(-50%, -50%)',
          filter: 'drop-shadow(0 0 4px rgba(56, 232, 255, 0.9))',
        }}
      />
    </Box>
  );
}
