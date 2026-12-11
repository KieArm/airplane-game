import { Color, Vector3 } from 'three';
import { groundHeight } from '../world/ground';

// Short-lived chunks thrown out when something is destroyed. A fixed pool; the oldest are reused.

export const MAX_DEBRIS = 400;
const GRAVITY = 9.81;
const DRAG = 0.6;

export interface Chunk {
  life: number;
  position: Vector3;
  velocity: Vector3;
  spin: Vector3;
  rotation: Vector3;
  size: number;
  color: Color;
}

export const debris: Chunk[] = Array.from({ length: MAX_DEBRIS }, () => ({
  life: 0,
  position: new Vector3(),
  velocity: new Vector3(),
  spin: new Vector3(),
  rotation: new Vector3(),
  size: 1,
  color: new Color(),
}));

let next = 0;

export function clearDebris(): void {
  for (const chunk of debris) chunk.life = 0;
}

export function burst(at: Vector3, color: string, count: number, speed: number, size: number, inherit?: Vector3): void {
  for (let i = 0; i < count; i++) {
    const chunk = debris[next];
    next = (next + 1) % MAX_DEBRIS;
    chunk.life = 1.5 + Math.random() * 1.5;
    chunk.position.copy(at);
    chunk.velocity
      .set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5)
      .normalize()
      .multiplyScalar(speed * (0.4 + Math.random() * 0.6));
    if (inherit) chunk.velocity.addScaledVector(inherit, 0.5);
    chunk.spin.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(12);
    chunk.size = size * (0.5 + Math.random());
    chunk.color.set(color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.2);
  }
}

export function updateDebris(dt: number): void {
  const drag = Math.exp(-DRAG * dt);
  for (const chunk of debris) {
    if (chunk.life <= 0) continue;
    chunk.life -= dt;
    chunk.velocity.multiplyScalar(drag);
    chunk.velocity.y -= GRAVITY * dt;
    chunk.position.addScaledVector(chunk.velocity, dt);
    chunk.rotation.addScaledVector(chunk.spin, dt);
    const floor = groundHeight(chunk.position.x, chunk.position.z);
    if (chunk.position.y < floor) {
      chunk.position.y = floor;
      chunk.velocity.set(chunk.velocity.x * 0.4, Math.abs(chunk.velocity.y) * 0.3, chunk.velocity.z * 0.4);
      chunk.spin.multiplyScalar(0.5);
    }
  }
}
