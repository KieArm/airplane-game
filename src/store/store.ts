import { create } from 'zustand';

// UI-facing game state only. Per-frame flight data lives in `flight/planeState` so it never
// triggers React renders; the HUD gets a rounded airspeed that only changes when it actually changes.
interface GameState {
  gameRunning: boolean;
  setGameRunning: (value: boolean) => void;
  targetsRemaining: number;
  setTargetsRemaining: (value: number) => void;
  airspeed: number;
  setAirspeed: (value: number) => void;
  music: boolean;
  setMusic: (value: boolean) => void;
  sound: boolean;
  setSound: (value: boolean) => void;
}

const useGameStore = create<GameState>((set) => ({
  gameRunning: false,
  setGameRunning: (value) => set({ gameRunning: value }),
  targetsRemaining: 9,
  setTargetsRemaining: (value) => set({ targetsRemaining: value }),
  airspeed: 0,
  setAirspeed: (value) => set({ airspeed: value }),
  music: true,
  setMusic: (value) => set({ music: value }),
  sound: true,
  setSound: (value) => set({ sound: value }),
}));

export default useGameStore;
