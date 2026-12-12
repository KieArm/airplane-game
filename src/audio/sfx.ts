// Sound effects synthesised with WebAudio: no audio files to download or license.
// GameAudio hands over its AudioContext and output node once they exist.

export type SoundEffect = 'shot' | 'hit' | 'pop' | 'boom' | 'ring' | 'cleanRing';

let context: AudioContext | null = null;
let output: AudioNode | null = null;
let enabled = true;
let noise: AudioBuffer | null = null;

export function connectSfx(audioContext: AudioContext, destination: AudioNode): void {
  context = audioContext;
  output = destination;
  noise = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}

export function setSfxEnabled(value: boolean): void {
  enabled = value;
}

function envelope(ctx: AudioContext, peak: number, attack: number, decay: number): GainNode {
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
  return gain;
}

function noiseBurst(ctx: AudioContext, out: AudioNode, filterHz: number, peak: number, decay: number): void {
  if (!noise) return;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.playbackRate.value = 0.8 + Math.random() * 0.4;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterHz;
  const gain = envelope(ctx, peak, 0.004, decay);
  source.connect(filter).connect(gain).connect(out);
  source.start();
  source.stop(ctx.currentTime + decay + 0.05);
}

function tone(ctx: AudioContext, out: AudioNode, frequency: number, start: number, peak: number, decay: number): void {
  const oscillator = ctx.createOscillator();
  oscillator.type = 'triangle';
  oscillator.frequency.value = frequency;
  const gain = ctx.createGain();
  const t = ctx.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  oscillator.connect(gain).connect(out);
  oscillator.start(t);
  oscillator.stop(t + decay + 0.05);
}

export function playSfx(effect: SoundEffect): void {
  const ctx = context;
  const out = output;
  if (!enabled || !ctx || !out || ctx.state !== 'running') return;

  switch (effect) {
    case 'shot':
      // A bright crack that sits above the engine's rumble, plus a short low thump for punch.
      noiseBurst(ctx, out, 4500, 0.28, 0.06);
      tone(ctx, out, 150, 0, 0.22, 0.06);
      break;
    case 'hit':
      noiseBurst(ctx, out, 5000, 0.2, 0.04);
      break;
    case 'pop':
      noiseBurst(ctx, out, 6000, 0.5, 0.12);
      tone(ctx, out, 520, 0, 0.15, 0.08);
      break;
    case 'boom':
      noiseBurst(ctx, out, 400, 0.9, 0.9);
      break;
    case 'ring':
      tone(ctx, out, 880, 0, 0.25, 0.25);
      tone(ctx, out, 1320, 0.08, 0.2, 0.35);
      break;
    case 'cleanRing':
      // The ring chime with a third, higher note on top: an arpeggio.
      tone(ctx, out, 880, 0, 0.25, 0.25);
      tone(ctx, out, 1320, 0.07, 0.22, 0.3);
      tone(ctx, out, 1760, 0.14, 0.22, 0.45);
      break;
  }
}
