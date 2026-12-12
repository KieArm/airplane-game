import { publish } from '../store/store';

// The current run: score, clock and combo. Rings add time; anything scored within the combo
// window of the last score raises the multiplier.

export const START_TIME = 60;
const MAX_TIME = 99;
const COMBO_WINDOW = 10;
const MAX_MULTIPLIER = 8;

interface Session {
  score: number;
  timeLeft: number;
  multiplier: number;
  /** Seconds since the last scoring event. */
  sinceLastScore: number;
}

const session: Session = { score: 0, timeLeft: START_TIME, multiplier: 1, sinceLastScore: Infinity };

function publishSession(): void {
  publish({ score: session.score, timeLeft: Math.ceil(session.timeLeft), multiplier: session.multiplier });
}

export function startSession(): void {
  session.score = 0;
  session.timeLeft = START_TIME;
  session.multiplier = 1;
  session.sinceLastScore = Infinity;
  publishSession();
}

/** Counts the clock down. Returns true when time has run out. */
export function updateSession(dt: number): boolean {
  session.timeLeft = Math.max(0, session.timeLeft - dt);
  session.sinceLastScore += dt;
  if (session.sinceLastScore > COMBO_WINDOW) session.multiplier = 1;
  publishSession();
  return session.timeLeft === 0;
}

/** Adds points at the current multiplier (raising it if within the combo window). Returns the points added. */
export function awardPoints(basePoints: number): number {
  session.multiplier = session.sinceLastScore <= COMBO_WINDOW ? Math.min(session.multiplier + 1, MAX_MULTIPLIER) : 1;
  session.sinceLastScore = 0;
  const points = basePoints * session.multiplier;
  session.score += points;
  publishSession();
  return points;
}

/** Share of the combo window left before the multiplier resets, 1 just after scoring down to 0. */
export function comboRemaining(): number {
  if (session.multiplier <= 1) return 0;
  return Math.max(0, 1 - session.sinceLastScore / COMBO_WINDOW);
}

export function addTime(seconds: number): void {
  session.timeLeft = Math.min(session.timeLeft + seconds, MAX_TIME);
  publishSession();
}
