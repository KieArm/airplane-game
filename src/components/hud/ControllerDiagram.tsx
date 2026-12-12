import type { PadFamily } from '../../input/gamepad';
import { BODY, BUMPER, PANEL, WING } from './controllerOutline';

// A front-on drawing of a modern twin-stick controller: light wings holding the D-pad and face
// buttons, a large touch panel at the top, and a dark band from under the panel down the inside
// of the long grips, with both sticks low on the band. Each control has a leader line out to what
// it does; the shoulder buttons, which can't be seen from the front, float above as labelled tabs.
// Buttons are named in words for the connected pad (PlayStation or Xbox names); no console
// maker's symbols or logos are drawn.
//
// The outlines are traced (controllerOutline.ts); this file places the buttons and labels on them.

const MIRROR_X = 605;
/** The drawing's extent, including the label columns either side. */
const VIEW = { x: -215, y: 18, width: 1040, height: 520 };
/** Rendered width in pixels; the height follows. */
const RENDER_WIDTH = 390;
const FONT = '"Segoe UI", system-ui, sans-serif';
const FONT_SIZE = 26;
const LIGHT = '#cdeffa';
const DARK = '#0c1d33';
const CYAN = '#38e8ff';
const LINE = 'rgba(56, 232, 255, 0.8)';

/** A button's name on each family of pad. */
type ButtonName = Record<PadFamily, string>;

function mirror(path: string): string {
  // Mirror every x about the centre line; the paths only use absolute commands with x, y pairs.
  return path.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${MIRROR_X - Number(x)} ${y}`);
}

interface Callout {
  /** Where the line starts, on the control. */
  from: [number, number];
  /** Where the line turns to run flat into the label column. */
  elbow: [number, number];
  side: 'left' | 'right';
  button: ButtonName;
  action: string;
}

const LEFT_COLUMN = -20;
const RIGHT_COLUMN = 625;

const CALLOUTS: Callout[] = [
  { from: [170, 195], elbow: [0, 185], side: 'left', button: { xbox: 'View', playstation: 'Create' }, action: 'Restart' },
  { from: [98, 258], elbow: [0, 272], side: 'left', button: { xbox: 'D-pad', playstation: 'D-pad' }, action: 'Menus' },
  { from: [190, 360], elbow: [0, 430], side: 'left', button: { xbox: 'Left stick', playstation: 'Left stick' }, action: 'Pitch & roll' },
  { from: [435, 195], elbow: [605, 185], side: 'right', button: { xbox: 'Menu', playstation: 'Options' }, action: 'Pause · start' },
  { from: [518, 258], elbow: [605, 272], side: 'right', button: { xbox: 'B', playstation: 'Circle' }, action: 'Back' },
  { from: [477, 299], elbow: [605, 350], side: 'right', button: { xbox: 'A', playstation: 'Cross' }, action: 'Fire · select' },
  { from: [415, 360], elbow: [605, 430], side: 'right', button: { xbox: 'Right stick', playstation: 'Right stick' }, action: 'Yaw' },
];

interface Tab {
  label: ButtonName;
  action: string;
  /** Centre of the tab. */
  x: number;
  y: number;
  /** Where its dashed line meets the shoulder. */
  shoulderY: number;
}

const TAB_WIDTH = 64;
const TAB_HEIGHT = 38;
const TABS: Tab[] = [
  { label: { xbox: 'LT', playstation: 'L2' }, action: 'Brake', x: 190, y: 50, shoulderY: 160 },
  { label: { xbox: 'RT', playstation: 'R2' }, action: 'Turbo', x: 415, y: 50, shoulderY: 160 },
];

function CalloutLine({ from, elbow, side, button, action, family }: Callout & { family: PadFamily }) {
  const left = side === 'left';
  const column = left ? LEFT_COLUMN : RIGHT_COLUMN;
  const end = column + (left ? 6 : -6);
  return (
    <g>
      <polyline points={`${from[0]},${from[1]} ${elbow[0]},${elbow[1]} ${end},${elbow[1]}`} fill='none' stroke={LINE} strokeWidth={2.5} />
      <circle cx={from[0]} cy={from[1]} r={6} fill={CYAN} />
      <text x={column} y={elbow[1] + 2} textAnchor={left ? 'end' : 'start'} fontFamily={FONT} fontSize={FONT_SIZE}>
        <tspan fill={CYAN} fontWeight={800}>
          {button[family]}
        </tspan>
        <tspan x={column} dy={FONT_SIZE + 4} fill='white' fontWeight={600}>
          {action}
        </tspan>
      </text>
    </g>
  );
}

function ShoulderTab({ label, action, x, y, shoulderY, family }: Tab & { family: PadFamily }) {
  const left = x < MIRROR_X / 2;
  return (
    <g>
      <line x1={x} y1={y + TAB_HEIGHT / 2} x2={x} y2={shoulderY} stroke={LINE} strokeWidth={2.5} strokeDasharray='7 6' />
      <rect x={x - TAB_WIDTH / 2} y={y - TAB_HEIGHT / 2} width={TAB_WIDTH} height={TAB_HEIGHT} rx={12} fill={LIGHT} />
      <text x={x} y={y + 9} textAnchor='middle' fontFamily={FONT} fontSize={FONT_SIZE - 2} fontWeight={800} fill={DARK}>
        {label[family]}
      </text>
      <text x={x + (left ? -1 : 1) * (TAB_WIDTH / 2 + 12)} y={y + 9} textAnchor={left ? 'end' : 'start'} fontFamily={FONT} fontSize={FONT_SIZE} fontWeight={600} fill='white'>
        {action}
      </text>
    </g>
  );
}

/** Four arrow-shaped buttons, each pointing in towards the centre. */
function DPad({ x, y }: { x: number; y: number }) {
  // The top button; the others are it turned a quarter at a time.
  const up = `M ${x - 15} ${y - 46} h 30 v 22 l -15 13 l -15 -13 Z`;
  return (
    <g>
      {[0, 90, 180, 270].map((angle) => (
        <path key={angle} d={up} transform={`rotate(${angle} ${x} ${y})`} fill='none' stroke={DARK} strokeWidth={3} strokeLinejoin='round' />
      ))}
    </g>
  );
}

function FaceButtons({ x, y }: { x: number; y: number }) {
  const reach = 41;
  const spots: [number, number][] = [
    [0, -reach],
    [-reach, 0],
    [reach, 0],
    [0, reach],
  ];
  return (
    <g>
      {spots.map(([dx, dy]) => (
        <circle key={`${dx},${dy}`} cx={x + dx} cy={y + dy} r={18} fill='none' stroke={DARK} strokeWidth={3} />
      ))}
    </g>
  );
}

function Stick({ x, y, letter }: { x: number; y: number; letter: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={33} fill={LIGHT} />
      <circle cx={x} cy={y} r={25} fill='none' stroke={DARK} strokeWidth={3} />
      <text x={x} y={y + 10} textAnchor='middle' fontFamily={FONT} fontSize={28} fontWeight={600} fill={DARK}>
        {letter}
      </text>
    </g>
  );
}

/** Two rows of speaker holes and a slot below, on the dark band. */
function Grille() {
  const holes: [number, number][] = [];
  for (let i = 0; i < 5; i++) holes.push([278 + i * 12, 292]);
  for (let i = 0; i < 4; i++) holes.push([284 + i * 12, 304]);
  return (
    <g fill='none' stroke={LIGHT} strokeOpacity={0.6} strokeWidth={2}>
      {holes.map(([cx, cy]) => (
        <circle key={`${cx},${cy}`} cx={cx} cy={cy} r={4} />
      ))}
      <rect x={287} y={362} width={31} height={7} rx={3.5} />
    </g>
  );
}

export function ControllerDiagram({ family }: { family: PadFamily }) {
  return (
    <svg
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
      width={RENDER_WIDTH}
      height={(RENDER_WIDTH * VIEW.height) / VIEW.width}
      data-controller-diagram
    >
      {[BUMPER, mirror(BUMPER)].map((d) => (
        <path key={d} d={d} fill={DARK} />
      ))}
      <path d={BODY} fill={DARK} />
      {[WING, mirror(WING)].map((d) => (
        <path key={d} d={d} fill={LIGHT} />
      ))}
      <path d={PANEL} fill={LIGHT} stroke={DARK} strokeWidth={2} />
      <rect x={163} y={181} width={14} height={28} rx={7} fill='none' stroke={DARK} strokeWidth={3} />
      <rect x={428} y={181} width={14} height={28} rx={7} fill='none' stroke={DARK} strokeWidth={3} />
      <DPad x={128} y={258} />
      <FaceButtons x={477} y={258} />
      <Stick x={213} y={335} letter='L' />
      <Stick x={392} y={335} letter='R' />
      <Grille />
      <path d={BODY} fill='none' stroke={CYAN} strokeOpacity={0.55} strokeWidth={2.5} />
      {TABS.map((tab) => (
        <ShoulderTab key={tab.label.xbox} {...tab} family={family} />
      ))}
      {CALLOUTS.map((callout) => (
        <CalloutLine key={callout.button.xbox} {...callout} family={family} />
      ))}
    </svg>
  );
}
