import { create } from 'zustand';

interface GameState {
  gameRunning: boolean;
  setGameRunning: (value: boolean) => void;
  targetsRemaining: number;
  setTargetsRemaining: (value: number) => void;
  speed: number;
  setSpeed: (value: number) => void;
  turboing: boolean;
  setTurboing: (value: boolean) => void;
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
  speed: 0.001,
  setSpeed: (value) => set({ speed: value }),
  turboing: false,
  setTurboing: (value) => set({ turboing: value }),
  music: true,
  setMusic: (value) => set({ music: value }),
  sound: true,
  setSound: (value) => set({ sound: value }),
}));

export default useGameStore;
