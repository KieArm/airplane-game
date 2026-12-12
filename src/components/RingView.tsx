import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CircleGeometry, CylinderGeometry, TorusGeometry } from 'three';
import type { Group, ShaderMaterial } from 'three';
import type { Ring } from '../game/rings';
import { RING_RADIUS, RING_TUBE, activeRing, nextRing } from '../game/rings';
import useGameStore from '../store/store';
import { HOLOGRAM_COLOR, createHologramFrameMaterial } from './effects/hologramFrame';
import { createHologramMembraneMaterial } from './effects/hologramMembrane';

/** Height of the light beam above the active ring, so it can be spotted from far away. */
const BEAM_HEIGHT = 700;
/** Width of the band of inward-flowing chevrons inside the active ring, metres. */
const CHEVRON_BAND = 6;
/** Brightness of the next-ring preview's frame, against 1 for the active ring. */
const PREVIEW_STRENGTH = 0.35;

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
      disc: new CircleGeometry(RING_RADIUS - RING_TUBE, 64),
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

interface Materials {
  frame: ShaderMaterial;
  membrane: ShaderMaterial;
  preview: ShaderMaterial;
}

function useRingMaterials(): Materials {
  const materials = useMemo<Materials>(
    () => ({
      frame: createHologramFrameMaterial(1),
      membrane: createHologramMembraneMaterial(RING_RADIUS - RING_TUBE, CHEVRON_BAND),
      preview: createHologramFrameMaterial(PREVIEW_STRENGTH),
    }),
    []
  );
  useEffect(
    () => () => {
      materials.frame.dispose();
      materials.membrane.dispose();
      materials.preview.dispose();
    },
    [materials]
  );
  return materials;
}

function placeAt(group: Group | null, ring: Ring): void {
  if (!group) return;
  group.position.copy(ring.centre);
  group.quaternion.copy(ring.rotation);
}

/**
 * The active ring as a hologram gate (a glowing cyan frame, chevrons flowing in towards the centre,
 * a beam of light above it) and a dim preview of the next.
 */
export default function RingView() {
  const playing = useGameStore((s) => s.phase === 'playing' || s.phase === 'paused');
  const active = useRef<Group>(null);
  const next = useRef<Group>(null);
  const beam = useRef<Group>(null);
  const { torus, disc, beam: beamGeometry } = useRingGeometries();
  const { frame, membrane, preview } = useRingMaterials();

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    frame.uniforms.uTime.value = time;
    membrane.uniforms.uTime.value = time;
    preview.uniforms.uTime.value = time;
    placeAt(active.current, activeRing);
    placeAt(next.current, nextRing);
    if (active.current) active.current.scale.setScalar(1 + Math.sin(time * 4) * 0.03);
    if (beam.current) beam.current.position.copy(activeRing.centre);
  });

  return (
    <group visible={playing}>
      <group ref={active}>
        <mesh geometry={torus} material={frame} />
        <mesh geometry={disc} material={membrane} />
      </group>
      <group ref={beam}>
        <mesh geometry={beamGeometry}>
          <meshBasicMaterial color={HOLOGRAM_COLOR} transparent opacity={0.18} side={2} depthWrite={false} blending={AdditiveBlending} fog={false} toneMapped={false} />
        </mesh>
      </group>
      <group ref={next} scale={0.8}>
        <mesh geometry={torus} material={preview} />
      </group>
    </group>
  );
}
