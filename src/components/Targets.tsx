import { useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Quaternion, TorusGeometry, Vector3 } from 'three';
import { plane } from '../flight/planeState';
import useGameStore from '../store/store';

interface Ring {
  id: number;
  center: Vector3;
  /** Unit normal of the ring's plane. */
  direction: Vector3;
  rotation: Quaternion;
}

const RING_COUNT = 9;
const RING_RADIUS = 0.15;
const SPAWN_EXTENT = new Vector3(3, 0.5, 3);
const RING_AXIS = new Vector3(0, 0, 1);

function randomPoint(scale: Vector3): Vector3 {
  return new Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).multiply(scale);
}

function createRings(): Ring[] {
  return Array.from({ length: RING_COUNT }, (_, id) => {
    const direction = randomPoint(new Vector3(1, 1, 1)).normalize();
    return {
      id,
      center: randomPoint(SPAWN_EXTENT),
      direction,
      rotation: new Quaternion().setFromUnitVectors(RING_AXIS, direction),
    };
  });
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
  const gameRunning = useGameStore((s) => s.gameRunning);
  const setTargetsRemaining = useGameStore((s) => s.setTargetsRemaining);
  const setGameRunning = useGameStore((s) => s.setGameRunning);
  const [rings, setRings] = useState<Ring[]>([]);
  const geometry = useMemo(() => new TorusGeometry(RING_RADIUS, 0.01, 5, 50), []);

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
    if (remaining.length === 0) setGameRunning(false);
  });

  return (
    <>
      {rings.map((ring) => (
        <mesh key={ring.id} geometry={geometry} position={ring.center} quaternion={ring.rotation}>
          <meshStandardMaterial wireframe={true} metalness={1} />
        </mesh>
      ))}
    </>
  );
}
