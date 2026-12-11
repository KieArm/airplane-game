import { useEffect, useState } from 'react';
import { useLoader, useThree } from '@react-three/fiber';
import { Audio, AudioListener, AudioLoader } from 'three';
import useGameStore from '../store/store';
import { connectSfx, setSfxEnabled } from '../audio/sfx';

const MUSIC_VOLUME = 0.3;
const ENGINE_VOLUME = 0.5;

interface Tracks {
  listener: AudioListener;
  music: Audio;
  engine: Audio;
}

function createTracks(): Tracks {
  const listener = new AudioListener();
  return { listener, music: new Audio(listener), engine: new Audio(listener) };
}

function setPlaying(track: Audio, shouldPlay: boolean): void {
  if (shouldPlay && !track.isPlaying) track.play();
  if (!shouldPlay && track.isPlaying) track.pause();
}

// The camera always sits right behind the plane, so the engine doesn't need positional audio:
// both tracks are plain non-positional sounds on a single listener. Renders nothing.
export default function GameAudio() {
  const flying = useGameStore((s) => s.phase === 'playing');
  // Music keeps going while paused; the engine stops.
  const inRun = useGameStore((s) => s.phase === 'playing' || s.phase === 'paused');
  const music = useGameStore((s) => s.settings.music);
  const sound = useGameStore((s) => s.settings.sound);

  const camera = useThree((s) => s.camera);
  const [tracks] = useState(createTracks);
  const [musicBuffer, engineBuffer] = useLoader(AudioLoader, ['./sounds/outer-space.mp3', './sounds/propeller.mp3']);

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
    tracks.music.setBuffer(musicBuffer).setLoop(true).setVolume(MUSIC_VOLUME);
    tracks.engine.setBuffer(engineBuffer).setLoop(true).setVolume(ENGINE_VOLUME);
  }, [tracks, musicBuffer, engineBuffer]);

  useEffect(() => {
    // Browsers start the audio context suspended until a user gesture; Start is that gesture.
    if (inRun) void tracks.listener.context.resume();
    setPlaying(tracks.music, music && inRun);
    setPlaying(tracks.engine, sound && flying);
  }, [tracks, flying, inRun, music, sound]);

  useEffect(
    () => () => {
      tracks.music.stop();
      tracks.engine.stop();
    },
    [tracks]
  );

  return null;
}
