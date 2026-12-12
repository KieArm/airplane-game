import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { plane } from '../../flight/planeState';
import { CRUISE_SPEED, STALL_SPEED } from '../../flight/flightModel';
import { HUD_CYAN, HUD_GOLD, HUD_RED, hudPanel } from './hudStyle';

// A round airspeed dial: a 240-degree scale open at the bottom, a filled arc and a needle showing
// the speed, a red band below stall speed, and the number in km/h underneath. It reads the plane's
// airspeed every animation frame and writes the SVG directly, so React never re-renders it.

const SIZE = 150;
const CENTRE = SIZE / 2;
const RADIUS = 58;
/** The scale runs clockwise from bottom left (150 degrees) to bottom right (390 degrees). */
const START_ANGLE = 150;
const SWEEP = 240;
const MAX_KMH = 350;
const TICK_STEP = 50;
const KMH_PER_MS = 3.6;
/** Above this the fill turns gold: turbo. */
const FAST_KMH = CRUISE_SPEED * KMH_PER_MS + 15;

function pointAt(kmh: number, radius: number): { x: number; y: number } {
  const angle = ((START_ANGLE + (Math.min(Math.max(kmh, 0), MAX_KMH) / MAX_KMH) * SWEEP) * Math.PI) / 180;
  return { x: CENTRE + Math.cos(angle) * radius, y: CENTRE + Math.sin(angle) * radius };
}

/** An SVG arc along the scale from one speed to another. */
function arcPath(fromKmh: number, toKmh: number, radius: number): string {
  const from = pointAt(fromKmh, radius);
  const to = pointAt(toKmh, radius);
  const largeArc = ((toKmh - fromKmh) / MAX_KMH) * SWEEP > 180 ? 1 : 0;
  return `M ${from.x} ${from.y} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y}`;
}

const TICKS = Array.from({ length: MAX_KMH / TICK_STEP + 1 }, (_, i) => i * TICK_STEP);

export function Speedometer({ compact = false }: { compact?: boolean }) {
  const fill = useRef<SVGPathElement>(null);
  const needle = useRef<SVGLineElement>(null);
  const digits = useRef<SVGTextElement>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const kmh = plane.airspeed * KMH_PER_MS;
      const tip = pointAt(kmh, RADIUS - 10);
      if (fill.current) {
        fill.current.setAttribute('d', arcPath(0, Math.max(kmh, 0.1), RADIUS));
        fill.current.setAttribute('stroke', kmh > FAST_KMH ? HUD_GOLD : HUD_CYAN);
      }
      needle.current?.setAttribute('x2', String(tip.x));
      needle.current?.setAttribute('y2', String(tip.y));
      if (digits.current) digits.current.textContent = String(Math.round(kmh));
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);

  const size = compact ? SIZE * 0.72 : SIZE;
  return (
    <Box sx={{ ...hudPanel, width: size, height: size, borderRadius: '50%', pointerEvents: 'none' }}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} width={size} height={size}>
        <path d={arcPath(0, MAX_KMH, RADIUS)} stroke='rgba(255, 255, 255, 0.15)' strokeWidth={8} fill='none' />
        <path d={arcPath(0, STALL_SPEED * KMH_PER_MS, RADIUS)} stroke={HUD_RED} strokeOpacity={0.7} strokeWidth={8} fill='none' />
        <path ref={fill} stroke={HUD_CYAN} strokeWidth={8} fill='none' strokeLinecap='round' style={{ filter: 'drop-shadow(0 0 3px currentColor)' }} />
        {TICKS.map((kmh) => {
          const outer = pointAt(kmh, RADIUS - 7);
          const inner = pointAt(kmh, RADIUS - (kmh % 100 === 0 ? 15 : 11));
          return <line key={kmh} x1={outer.x} y1={outer.y} x2={inner.x} y2={inner.y} stroke='white' strokeOpacity={0.7} strokeWidth={2} />;
        })}
        <line ref={needle} x1={CENTRE} y1={CENTRE} x2={CENTRE} y2={CENTRE} stroke='#ff8a3d' strokeWidth={3} strokeLinecap='round' />
        <circle cx={CENTRE} cy={CENTRE} r={5} fill='#ff8a3d' />
        <text
          ref={digits}
          x={CENTRE}
          y={CENTRE + 42}
          textAnchor='middle'
          fill='white'
          fontSize={26}
          fontWeight={900}
          fontStyle='italic'
          fontFamily='"Segoe UI", system-ui, sans-serif'
        >
          0
        </text>
        <text x={CENTRE} y={CENTRE + 56} textAnchor='middle' fill='rgba(168, 244, 255, 0.85)' fontSize={9} fontWeight={800} letterSpacing='0.14em' fontFamily='"Segoe UI", system-ui, sans-serif'>
          KM/H
        </text>
      </svg>
    </Box>
  );
}
