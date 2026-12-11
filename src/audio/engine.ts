// The plane's engine and wind noise. The engine is a looped propeller recording whose pitch and
// level follow speed and turbo; the rush of air is synthesised filtered noise.

/** Engine playback rate: the recording's own pitch at cruise, higher with speed and turbo. */
const BASE_RATE = 0.85;
const SPEED_RATE = 0.25;
const TURBO_RATE = 0.2;
const ENGINE_LEVEL = 0.25;
/** Extra engine level at full turbo, as a fraction of ENGINE_LEVEL. */
const TURBO_LEVEL = 0.15;
const WIND_LEVEL = 0.16;
/** Seconds to fade in or out, so starting and stopping never clicks. */
const FADE = 0.25;
/** Seconds for pitch and levels to follow changes: engines don't jump. */
const GLIDE = 0.15;

/** Where the loop sits in the engine MP3, seconds (see ENGINE_LOOP in GameAudio). */
export interface LoopPoints {
  start: number;
  end: number;
}

export interface EngineSound {
  /** Fades the engine in or out. */
  setRunning: (running: boolean) => void;
  /** speed: 0 at a standstill, 1 at top (turbo) speed. turbo: 0..1. */
  update: (speed: number, turbo: number) => void;
}

function noiseBuffer(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createEngineSound(context: BaseAudioContext, output: AudioNode, recording: AudioBuffer, loop: LoopPoints): EngineSound {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(output);

  const engine = context.createBufferSource();
  engine.buffer = recording;
  engine.loop = true;
  engine.loopStart = loop.start;
  engine.loopEnd = loop.end;
  const engineLevel = context.createGain();
  engineLevel.gain.value = ENGINE_LEVEL;
  engine.connect(engineLevel).connect(master);

  // Wind: looping noise through a band-pass, louder and brighter with speed.
  const wind = context.createBufferSource();
  wind.buffer = noiseBuffer(context);
  wind.loop = true;
  const windFilter = context.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.Q.value = 0.7;
  const windLevel = context.createGain();
  windLevel.gain.value = 0;
  wind.connect(windFilter).connect(windLevel).connect(master);

  engine.start(0, loop.start);
  wind.start();

  return {
    setRunning(running) {
      master.gain.setTargetAtTime(running ? 1 : 0, context.currentTime, FADE / 3);
    },
    update(speed, turbo) {
      const now = context.currentTime;
      const clampedSpeed = Math.min(speed, 1);
      engine.playbackRate.setTargetAtTime(BASE_RATE + SPEED_RATE * clampedSpeed + TURBO_RATE * turbo, now, GLIDE);
      engineLevel.gain.setTargetAtTime(ENGINE_LEVEL * (1 + TURBO_LEVEL * turbo), now, GLIDE);
      windFilter.frequency.setTargetAtTime(500 + 1500 * clampedSpeed, now, GLIDE);
      windLevel.gain.setTargetAtTime(WIND_LEVEL * clampedSpeed * clampedSpeed, now, GLIDE);
    },
  };
}
