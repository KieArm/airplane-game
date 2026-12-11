import { useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Quaternion, TorusGeometry, Vector3 } from 'three';
import { plane } from '../flight/planeState';
import useGameStore from '../store/store';
import { groundHeight } from '../world/ground';
import { ISLAND_HALF_SIZE } from '../world/worldConfig';

interface Ring {
  id: number;
  center: Vector3;
  /** Unit normal of the ring's plane. */
  direction: Vector3;
  rotation: Quaternion;
}

const RING_COUNT = 9;
const RING_RADIUS = 15;
const RING_TUBE = 1.2;
/** Rings stay this far inside the island edge. */
const SPAWN_MARGIN = 200;
const MIN_HEIGHT_ABOVE_GROUND = 40;
const MAX_HEIGHT_ABOVE_GROUND = 220;
/** Max tilt of a ring away from vertical, radians. */
const MAX_TILT = 0.25;
const RING_AXIS = new Vector3(0, 0, 1);

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createRing(id: number): Ring {
  const extent = ISLAND_HALF_SIZE - SPAWN_MARGIN;
  const x = randomBetween(-extent, extent);
  const z = randomBetween(-extent, extent);
  const y = groundHeight(x, z) + randomBetween(MIN_HEIGHT_ABOVE_GROUND, MAX_HEIGHT_ABOVE_GROUND);

  // Upright rings facing a random compass direction, tilted a little for variety.
  const heading = Math.random() * Math.PI * 2;
  const tilt = randomBetween(-MAX_TILT, MAX_TILT);
  const direction = new Vector3(Math.sin(heading) * Math.cos(tilt), Math.sin(tilt), Math.cos(heading) * Math.cos(tilt));

  return {
    id,
    center: new Vector3(x, y, z),
    direction,
    rotation: new Quaternion().setFromUnitVectors(RING_AXIS, direction),
  };
}

function createRings(): Ring[] {
  return Array.from({ length: RING_COUNT }, (_, id) => createRing(id));
}

const toPrevious = new Vector3();
const toCurrent = new Vector3();
const crossing = new Vector3();

/**
 * True when the plane's movement this frame (previous -> current position) passed through the ring.
 * Testing the whole segment means fast planes or slow frames can't skip over a ring.
 */
function flewThrough(ring: Ring): boolean {
  const before = ring.direction.dot(toPrevious.subVectors(plane.previousPosition, ring.center));
  const after = ring.direction.dot(toCurrent.subVectors(plane.position, ring.center));
  if (before === after || Math.sign(before) === Math.sign(after)) return false;

  const t = before / (before - after);
  crossing.lerpVectors(plane.previousPosition, plane.position, t);
  return crossing.distanceTo(ring.center) < RING_RADIUS;
}

export default function Targets() {
  const gameRunning = useGameStore((s) => s.phase === 'playing');
  const setTargetsRemaining = useGameStore((s) => s.setTargetsRemaining);
  const setPhase = useGameStore((s) => s.setPhase);
  const [rings, setRings] = useState<Ring[]>([]);
  const geometry = useMemo(() => new TorusGeometry(RING_RADIUS, RING_TUBE, 8, 64), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    if (!gameRunning) return;
    const fresh = createRings();
    setRings(fresh);
    setTargetsRemaining(fresh.length);
  }, [gameRunning, setTargetsRemaining]);

  useFrame(() => {
    if (!gameRunning || rings.length === 0) return;
    const remaining = rings.filter((ring) => !flewThrough(ring));
    if (remaining.length === rings.length) return;

    setRings(remaining);
    setTargetsRemaining(remaining.length);
    if (remaining.length === 0) setPhase('complete');
  });

  return (
    <>
      {rings.map((ring) => (
        <mesh key={ring.id} geometry={geometry} position={ring.center} quaternion={ring.rotation}>
          <meshStandardMaterial color='#ffc94a' emissive='#ffb020' emissiveIntensity={2.5} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
