import { Vector3 } from 'three';

// Short-lived bright sparks thrown off where bullets hit, plus the muzzle flash timers.

export const MAX_SPARKS = 160;
const SPARK_LIFE = 0.35;
const SPARK_SPEED = 45;
const GRAVITY = 9.81;
/** How long a muzzle flash shows after a shot, seconds. */
export const MUZZLE_FLASH_TIME = 0.05;

export interface Spark {
  life: number;
  position: Vector3;
  velocity: Vector3;
}

export const sparks: Spark[] = Array.from({ length: MAX_SPARKS }, () => ({
  life: 0,
  position: new Vector3(),
  velocity: new Vector3(),
}));

/** Seconds of flash left on each wing gun (index matches the bullets module's muzzles). */
export const muzzleFlash = [0, 0];

let next = 0;

export function clearSparks(): void {
  for (const spark of sparks) spark.life = 0;
  muzzleFlash.fill(0);
}

export function flashMuzzle(index: number): void {
  muzzleFlash[index] = MUZZLE_FLASH_TIME;
}

/** A spray of sparks at `at`, thrown back roughly against the bullet's direction of travel. */
export function sparkBurst(at: Vector3, incoming: Vector3, count = 10): void {
  for (let i = 0; i < count; i++) {
    const spark = sparks[next];
    next = (next + 1) % MAX_SPARKS;
    spark.life = SPARK_LIFE * (0.5 + Math.random() * 0.5);
    spark.position.copy(at);
    spark.velocity
      .set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5)
      .normalize()
      .addScaledVector(incoming, -0.8)
      .normalize()
      .multiplyScalar(SPARK_SPEED * (0.4 + Math.random() * 0.6));
  }
}

export function updateSparks(dt: number): void {
  for (let i = 0; i < muzzleFlash.length; i++) muzzleFlash[i] = Math.max(0, muzzleFlash[i] - dt);
  for (const spark of sparks) {
    if (spark.life <= 0) continue;
    spark.life -= dt;
    spark.velocity.y -= GRAVITY * dt;
    spark.position.addScaledVector(spark.velocity, dt);
  }
}
