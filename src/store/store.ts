import { create } from 'zustand';
import type { Settings } from './settings';
import { loadSettings, saveSettings } from './settings';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'crashed' | 'timeUp';

const BEST_SCORE_KEY = 'airplane-game:best';

function loadBest(): number {
  const stored = Number(window.localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(stored) ? stored : 0;
}

// UI-facing game state only. Per-frame data (plane, targets, bullets) lives in plain modules so
// frames never trigger React renders; values here change only when the HUD should change.
interface GameState {
  phase: GamePhase;
  setPhase: (value: GamePhase) => void;
  /** Increments for every new run, so a restart mid-run still resets everything. */
  runId: number;
  /** Starts a run; does nothing until the world has loaded. */
  startRun: () => void;
  /** True once the island is built and the first frames have drawn (shaders compiled). */
  worldReady: boolean;
  setWorldReady: () => void;
  /** Label of the course seed (today's date, or the URL's `seed`). */
  seed: string;
  setSeed: (value: string) => void;
  score: number;
  /** Whole seconds left on the clock. */
  timeLeft: number;
  multiplier: number;
  best: number;
  /** Saves the run's score as the best if it beats it. Returns true for a new best. */
  submitScore: () => boolean;
  newBest: boolean;
  /** Displayed airspeed in km/h. */
  airspeed: number;
  outOfBounds: boolean;
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => void;
  /** Pauses a run in progress, or resumes a paused one. */
  togglePause: () => void;
}

const useGameStore = create<GameState>((set, get) => ({
  phase: 'menu',
  setPhase: (value) => set({ phase: value }),
  runId: 0,
  startRun: () => {
    if (!get().worldReady) return;
    set((s) => ({ phase: 'playing', runId: s.runId + 1, newBest: false }));
  },
  worldReady: false,
  setWorldReady: () => set({ worldReady: true }),
  seed: '',
  setSeed: (value) => set({ seed: value }),
  score: 0,
  timeLeft: 0,
  multiplier: 1,
  best: loadBest(),
  submitScore: () => {
    const { score, best } = get();
    const newBest = score > best;
    if (newBest) window.localStorage.setItem(BEST_SCORE_KEY, String(score));
    set({ best: Math.max(score, best), newBest });
    return newBest;
  },
  newBest: false,
  airspeed: 0,
  outOfBounds: false,
  settings: loadSettings(),
  updateSettings: (changes) => {
    const settings = { ...get().settings, ...changes };
    saveSettings(settings);
    set({ settings });
  },
  togglePause: () => {
    const { phase } = get();
    if (phase === 'playing') set({ phase: 'paused' });
    else if (phase === 'paused') set({ phase: 'playing' });
  },
}));

/** Sets store values only when they differ, so per-frame publishing doesn't re-render anything. */
export function publish(values: Partial<GameState>): void {
  const state = useGameStore.getState();
  const changed = (Object.keys(values) as (keyof GameState)[]).some((key) => state[key] !== values[key]);
  if (changed) useGameStore.setState(values);
}

export default useGameStore;
