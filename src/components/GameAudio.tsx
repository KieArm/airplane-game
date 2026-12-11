import { useEffect, useState } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { Audio, AudioListener, AudioLoader } from 'three';
import useGameStore from '../store/store';
import { connectSfx, setSfxEnabled } from '../audio/sfx';
import { createEngineSound } from '../audio/engine';
import type { EngineSound } from '../audio/engine';
import { plane } from '../flight/planeState';
import { TURBO_SPEED } from '../flight/flightModel';

const MUSIC_VOLUME = 0.3;
const MUSIC_URL = './sounds/the-arplands.mp3';
/**
 * Where the track's 144 s sit in the decoded MP3, seconds. MP3 encoding adds 1105 samples (at
 * 48 kHz) of silence in front and pads the end, so looping the whole buffer would stutter.
 */
const MUSIC_LOOP_START = 1105 / 48000;
const MUSIC_LOOP_END = MUSIC_LOOP_START + 144;

interface Tracks {
  listener: AudioListener;
  music: Audio;
  engine: EngineSound;
}

function createTracks(): Tracks {
  const listener = new AudioListener();
  return { listener, music: new Audio(listener), engine: createEngineSound(listener.context, listener.getInput()) };
}

function setPlaying(track: Audio, shouldPlay: boolean): void {
  if (shouldPlay && !track.isPlaying) track.play();
  if (!shouldPlay && track.isPlaying) track.pause();
}

// The camera always sits right behind the plane, so nothing needs positional audio: the music,
// the synthesised engine and the sound effects all play through one listener. Renders nothing.
export default function GameAudio() {
  const flying = useGameStore((s) => s.phase === 'playing');
  // Music keeps going while paused; the engine stops.
  const inRun = useGameStore((s) => s.phase === 'playing' || s.phase === 'paused');
  const music = useGameStore((s) => s.settings.music);
  const sound = useGameStore((s) => s.settings.sound);

  const camera = useThree((s) => s.camera);
  const [tracks] = useState(createTracks);
  const musicBuffer = useLoader(AudioLoader, MUSIC_URL);

  useEffect(() => {
    connectSfx(tracks.listener.context, tracks.listener.getInput());
  }, [tracks]);

  useEffect(() => {
    setSfxEnabled(sound);
  }, [sound]);

  useEffect(() => {
    camera.add(tracks.listener);
    return () => {
      camera.remove(tracks.listener);
    };
  }, [camera, tracks]);

  useEffect(() => {
    tracks.music.setBuffer(musicBuffer);
    tracks.music.setLoop(true);
    tracks.music.setLoopStart(MUSIC_LOOP_START);
    tracks.music.setLoopEnd(MUSIC_LOOP_END);
    tracks.music.setVolume(MUSIC_VOLUME);
  }, [tracks, musicBuffer]);

  useEffect(() => {
    // Browsers start the audio context suspended until a user gesture; Start is that gesture.
    if (inRun) void tracks.listener.context.resume();
    setPlaying(tracks.music, music && inRun);
    tracks.engine.setRunning(sound && flying);
  }, [tracks, flying, inRun, music, sound]);

  useFrame(() => {
    if (flying) tracks.engine.update(plane.airspeed / TURBO_SPEED, plane.turbo);
  });

  useEffect(
    () => () => {
      tracks.music.stop();
      tracks.engine.setRunning(false);
    },
    [tracks]
  );

  return null;
}
