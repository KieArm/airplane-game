import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CircleGeometry, CylinderGeometry, TorusGeometry } from 'three';
import type { Group } from 'three';
import type { Ring } from '../game/rings';
import { RING_RADIUS, RING_TUBE, activeRing, nextRing } from '../game/rings';
import useGameStore from '../store/store';
import { createRingLampTexture } from './effects/ringLamps';

/** Height of the light beam above the active ring, so it can be spotted from far away. */
const BEAM_HEIGHT = 700;
/** How fast the lamps chase around the active ring: texture tiles (three lamps each) per second. */
const CHASE_SPEED = 2;

interface Geometries {
  torus: TorusGeometry;
  disc: CircleGeometry;
  beam: CylinderGeometry;
}

function useRingGeometries(): Geometries {
  const geometries = useMemo<Geometries>(() => {
    const beam = new CylinderGeometry(2.5, 2.5, BEAM_HEIGHT, 12, 1, true);
    beam.translate(0, BEAM_HEIGHT / 2, 0);
    return {
      torus: new TorusGeometry(RING_RADIUS, RING_TUBE, 20, 96),
      disc: new CircleGeometry(RING_RADIUS - RING_TUBE, 48),
      beam,
    };
  }, []);
  useEffect(
    () => () => {
      geometries.torus.dispose();
      geometries.disc.dispose();
      geometries.beam.dispose();
    },
    [geometries]
  );
  return geometries;
}

function placeAt(group: Group | null, ring: Ring): void {
  if (!group) return;
  group.position.copy(ring.centre);
  group.quaternion.copy(ring.rotation);
}

/**
 * The active ring (gold, pulsing, lamps chasing around it, a beam of light above it) and a dim
 * silver preview of the next.
 */
export default function RingView() {
  const playing = useGameStore((s) => s.phase === 'playing' || s.phase === 'paused');
  const active = useRef<Group>(null);
  const next = useRef<Group>(null);
  const beam = useRef<Group>(null);
  const { torus, disc, beam: beamGeometry } = useRingGeometries();
  const lamps = useMemo(() => createRingLampTexture(), []);
  useEffect(() => () => lamps.dispose(), [lamps]);

  useFrame(({ clock }) => {
    lamps.offset.x = clock.elapsedTime * CHASE_SPEED;
    placeAt(active.current, activeRing);
    placeAt(next.current, nextRing);
    if (active.current) active.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * 0.04);
    if (beam.current) beam.current.position.copy(activeRing.centre);
  });

  return (
    <group visible={playing}>
      <group ref={active}>
        {/* Polished gold, lit and shadowed by the sun, with chasing lamps bright enough to glow. */}
        <mesh geometry={torus} castShadow receiveShadow>
          <meshStandardMaterial color='#e2a43a' metalness={0.85} roughness={0.3} emissive='#ffd27a' emissiveMap={lamps} emissiveIntensity={6} />
        </mesh>
        <mesh geometry={disc}>
          <meshBasicMaterial color='#ffd970' transparent opacity={0.12} side={2} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
      <group ref={beam}>
        <mesh geometry={beamGeometry}>
          <meshBasicMaterial color='#ffcc55' transparent opacity={0.18} side={2} depthWrite={false} blending={AdditiveBlending} fog={false} toneMapped={false} />
        </mesh>
      </group>
      <group ref={next} scale={0.8}>
        <mesh geometry={torus} castShadow receiveShadow>
          <meshStandardMaterial color='#9fb7c9' metalness={0.7} roughness={0.4} emissive='#bcd4e6' emissiveMap={lamps} emissiveIntensity={0.8} transparent opacity={0.75} />
        </mesh>
      </group>
    </group>
  );
}
