// The plane's engine and wind noise, synthesised with WebAudio (no audio file to download or
// license). A low sawtooth drone through a low-pass filter, pulsed at the propeller's blade rate,
// plus filtered noise for the rush of air. Pitch, brightness and wind follow speed and turbo.

/** Engine note at a standstill and how much it rises at full speed / full turbo, Hz. */
const BASE_PITCH = 42;
const SPEED_PITCH = 26;
const TURBO_PITCH = 22;
/** Low-pass cutoff: muffled at idle, opening up (brighter, harsher) with turbo, Hz. */
const BASE_CUTOFF = 380;
const TURBO_CUTOFF = 1400;
/** Propeller beat as a fraction of the engine note: the "thrum". */
const BLADE_RATE = 0.5;
const BLADE_DEPTH = 0.35;
const ENGINE_LEVEL = 0.22;
const WIND_LEVEL = 0.16;
/** Seconds to fade in or out, so starting and stopping never clicks. */
const FADE = 0.25;
/** Seconds for pitch and filter to follow changes: engines don't jump. */
const GLIDE = 0.15;

export interface EngineSound {
  /** Fades the engine in or out. */
  setRunning: (running: boolean) => void;
  /** speed: 0 at a standstill, 1 at top (turbo) speed. turbo: 0..1. */
  update: (speed: number, turbo: number) => void;
}

function noiseBuffer(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createEngineSound(context: AudioContext, output: AudioNode): EngineSound {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(output);

  // Engine: sawtooth plus a sine an octave down for weight, filtered, then pulsed by the blades.
  const engine = context.createOscillator();
  engine.type = 'sawtooth';
  const sub = context.createOscillator();
  sub.type = 'sine';
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 2;
  const pulse = context.createGain();
  pulse.gain.value = 1 - BLADE_DEPTH;
  const blades = context.createOscillator();
  const bladeDepth = context.createGain();
  bladeDepth.gain.value = BLADE_DEPTH;
  blades.connect(bladeDepth).connect(pulse.gain);
  const engineLevel = context.createGain();
  engineLevel.gain.value = ENGINE_LEVEL;
  engine.connect(filter);
  sub.connect(filter);
  filter.connect(pulse).connect(engineLevel).connect(master);

  // Wind: looping noise through a band-pass, louder with speed.
  const wind = context.createBufferSource();
  wind.buffer = noiseBuffer(context);
  wind.loop = true;
  const windFilter = context.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.Q.value = 0.7;
  const windLevel = context.createGain();
  windLevel.gain.value = 0;
  wind.connect(windFilter).connect(windLevel).connect(master);

  for (const source of [engine, sub, blades, wind]) source.start();

  return {
    setRunning(running) {
      master.gain.setTargetAtTime(running ? 1 : 0, context.currentTime, FADE / 3);
    },
    update(speed, turbo) {
      const now = context.currentTime;
      const pitch = BASE_PITCH + SPEED_PITCH * Math.min(speed, 1) + TURBO_PITCH * turbo;
      engine.frequency.setTargetAtTime(pitch, now, GLIDE);
      sub.frequency.setTargetAtTime(pitch / 2, now, GLIDE);
      blades.frequency.setTargetAtTime(pitch * BLADE_RATE, now, GLIDE);
      filter.frequency.setTargetAtTime(BASE_CUTOFF + TURBO_CUTOFF * turbo + 300 * speed, now, GLIDE);
      windFilter.frequency.setTargetAtTime(500 + 1500 * speed, now, GLIDE);
      windLevel.gain.setTargetAtTime(WIND_LEVEL * speed * speed, now, GLIDE);
    },
  };
}
