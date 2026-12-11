import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { WebGLRenderTarget } from 'three';
import type { Camera, Object3D, Scene, WebGLRenderer } from 'three';
import useGameStore from '../store/store';

/** Frames to wait: shaders compile on the first one, so it's the slow one. */
const FRAMES_BEFORE_READY = 2;

/**
 * Compiles the shaders of everything in the scene, including what's hidden until a run starts
 * (rings, crosshair). Three compiles a shader the first time it's drawn, and those took a quarter
 * of a second, freezing the start of the first run. `compile` skips hidden objects, so they're
 * shown just for the call. The scene is drawn into the post-processing buffer, not the screen, and
 * shaders differ between the two (colour space), so with post-processing on, a render target is
 * bound for the call too.
 */
function compileEverything(gl: WebGLRenderer, scene: Scene, camera: Camera, postProcessing: boolean): void {
  const hidden: Object3D[] = [];
  scene.traverse((object) => {
    if (object.visible) return;
    hidden.push(object);
    object.visible = true;
  });
  if (postProcessing) {
    const target = new WebGLRenderTarget(1, 1);
    const previous = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.compile(scene, camera);
    gl.setRenderTarget(previous);
    target.dispose();
  } else {
    gl.compile(scene, camera);
  }
  for (const object of hidden) object.visible = false;
}

// Mounted inside the scene's Suspense, so it only runs once every model is loaded and the island
// is built. Tells the menu the world is ready a couple of frames later, after shaders compile.
export default function WorldReady({ postProcessing }: { postProcessing: boolean }) {
  const frames = useRef(0);
  useFrame(({ gl, scene, camera }) => {
    if (frames.current > FRAMES_BEFORE_READY) return;
    if (frames.current === 0) compileEverything(gl, scene, camera, postProcessing);
    frames.current++;
    if (frames.current > FRAMES_BEFORE_READY) useGameStore.getState().setWorldReady();
  });
  return null;
}
