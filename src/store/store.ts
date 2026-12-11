import { create } from 'zustand';

export type GamePhase = 'menu' | 'playing' | 'crashed' | 'complete';

// UI-facing game state only. Per-frame flight data lives in `flight/planeState` so it never
// triggers React renders; the HUD gets a rounded airspeed that only changes when it actually changes.
interface GameState {
  phase: GamePhase;
  setPhase: (value: GamePhase) => void;
  targetsRemaining: number;
  setTargetsRemaining: (value: number) => void;
  /** Displayed airspeed in km/h. */
  airspeed: number;
  setAirspeed: (value: number) => void;
  outOfBounds: boolean;
  setOutOfBounds: (value: boolean) => void;
  music: boolean;
  setMusic: (value: boolean) => void;
  sound: boolean;
  setSound: (value: boolean) => void;
}

const useGameStore = create<GameState>((set) => ({
  phase: 'menu',
  setPhase: (value) => set({ phase: value }),
  targetsRemaining: 9,
  setTargetsRemaining: (value) => set({ targetsRemaining: value }),
  airspeed: 0,
  setAirspeed: (value) => set({ airspeed: value }),
  outOfBounds: false,
  setOutOfBounds: (value) => set({ outOfBounds: value }),
  music: true,
  setMusic: (value) => set({ music: value }),
  sound: true,
  setSound: (value) => set({ sound: value }),
}));

export default useGameStore;
