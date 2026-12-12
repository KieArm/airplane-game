import { HUD_CYAN } from './hudStyle';

// A line drawing of a twin-stick controller (standard layout, Xbox names), with leader lines out
// to what each control does in the game.

const WIDTH = 420;
const HEIGHT = 230;
/** Drawn smaller than its coordinates, to stay clear of a centred menu on a laptop screen. */
const SCALE = 0.82;
const FONT = '"Segoe UI", system-ui, sans-serif';
const OUTLINE = 'rgba(168, 244, 255, 0.85)';

/** The pad's body, grips included, as one outline. */
const BODY =
  'M 150 72 Q 210 60 270 72 Q 305 80 312 125 Q 320 182 293 190 Q 268 197 252 160 L 168 160 Q 152 197 127 190 Q 100 182 108 125 Q 115 80 150 72 Z';

interface Callout {
  /** Where the line starts, on the control. */
  from: [number, number];
  /** Where the label sits; the line ends beside it. */
  to: [number, number];
  button: string;
  action: string;
  anchor: 'start' | 'end' | 'middle';
}

const CALLOUTS: Callout[] = [
  { from: [140, 58], to: [96, 22], button: 'LT', action: 'Brake', anchor: 'end' },
  { from: [280, 58], to: [324, 22], button: 'RT', action: 'Turbo', anchor: 'start' },
  { from: [150, 104], to: [92, 92], button: 'Left stick', action: 'Pitch & roll', anchor: 'end' },
  { from: [172, 140], to: [92, 150], button: 'D-pad', action: 'Menus', anchor: 'end' },
  { from: [268, 112], to: [328, 82], button: 'A / RB', action: 'Fire · select', anchor: 'start' },
  { from: [282, 98], to: [328, 120], button: 'B', action: 'Back', anchor: 'start' },
  { from: [246, 140], to: [328, 160], button: 'Right stick', action: 'Yaw', anchor: 'start' },
  { from: [196, 98], to: [150, 214], button: 'View', action: 'Restart', anchor: 'middle' },
  { from: [224, 98], to: [270, 214], button: 'Menu', action: 'Pause · start', anchor: 'middle' },
];

function Label({ to, button, action, anchor }: Callout) {
  return (
    <text x={to[0]} y={to[1]} textAnchor={anchor} fontFamily={FONT}>
      <tspan fill={HUD_CYAN} fontSize={11} fontWeight={800}>
        {button}
      </tspan>
      <tspan x={to[0]} dy={13} fill='white' fontSize={11} fontWeight={600}>
        {action}
      </tspan>
    </text>
  );
}

/** Where the leader line meets its label: just short of the text, at its first line. */
function lineEnd({ to, anchor }: Callout): [number, number] {
  if (anchor === 'middle') return [to[0], to[1] - 12];
  return [to[0] + (anchor === 'end' ? 6 : -6), to[1] - 4];
}

export function ControllerDiagram() {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH * SCALE} height={HEIGHT * SCALE}>
      {/* Triggers and bumpers. */}
      <rect x={126} y={52} width={30} height={10} rx={5} fill='none' stroke={OUTLINE} strokeWidth={1.5} />
      <rect x={264} y={52} width={30} height={10} rx={5} fill='none' stroke={OUTLINE} strokeWidth={1.5} />
      <path d={BODY} fill='rgba(8, 20, 38, 0.6)' stroke={OUTLINE} strokeWidth={2} />
      {/* Sticks, D-pad, face buttons, View and Menu. */}
      <circle cx={150} cy={104} r={14} fill='none' stroke={OUTLINE} strokeWidth={2} />
      <circle cx={150} cy={104} r={7} fill={OUTLINE} fillOpacity={0.4} />
      <circle cx={246} cy={140} r={14} fill='none' stroke={OUTLINE} strokeWidth={2} />
      <circle cx={246} cy={140} r={7} fill={OUTLINE} fillOpacity={0.4} />
      <path d='M 166 132 h 12 v 6 h 6 v 12 h -6 v 6 h -12 v -6 h -6 v -12 h 6 Z' transform='translate(0 -8)' fill='none' stroke={OUTLINE} strokeWidth={1.5} />
      {[
        { x: 268, y: 84, name: 'Y' },
        { x: 254, y: 98, name: 'X' },
        { x: 282, y: 98, name: 'B' },
        { x: 268, y: 112, name: 'A' },
      ].map(({ x, y, name }) => (
        <g key={name}>
          <circle cx={x} cy={y} r={7} fill={name === 'A' ? HUD_CYAN : 'none'} fillOpacity={name === 'A' ? 0.35 : 0} stroke={OUTLINE} strokeWidth={1.5} />
          <text x={x} y={y + 3.5} textAnchor='middle' fontSize={9} fontWeight={800} fontFamily={FONT} fill='white'>
            {name}
          </text>
        </g>
      ))}
      <rect x={190} y={94} width={12} height={8} rx={3} fill='none' stroke={OUTLINE} strokeWidth={1.5} />
      <rect x={218} y={94} width={12} height={8} rx={3} fill='none' stroke={OUTLINE} strokeWidth={1.5} />
      {CALLOUTS.map((callout) => {
        const [x2, y2] = lineEnd(callout);
        return (
          <g key={callout.button}>
            <line x1={callout.from[0]} y1={callout.from[1]} x2={x2} y2={y2} stroke={HUD_CYAN} strokeOpacity={0.7} strokeWidth={1} />
            <circle cx={callout.from[0]} cy={callout.from[1]} r={2} fill={HUD_CYAN} />
            <Label {...callout} />
          </g>
        );
      })}
    </svg>
  );
}
