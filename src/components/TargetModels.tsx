import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Color, Mesh, MeshStandardMaterial } from 'three';
import type { Group, Object3D } from 'three';
import type { TargetKind } from '../game/targets';
import { TARGET_KINDS, targets } from '../game/targets';

const MODEL_URLS: Record<TargetKind, string> = {
  balloon: './models/props/hot-air-balloon.glb',
  blimp: './models/props/blimp.glb',
};
/** Material in the balloon model that takes each balloon's colour (the other panels stay cream). */
const BALLOON_TINTED_MATERIAL = 'EnvelopeTint';
/** The burner flame: it flickers, and keeps its own glow when the rest of the model flashes. */
const FLAME_MATERIAL = 'Flame';
const FLASH_COLOR = new Color('#ffffff');
/** Hit flash brightness: above the bloom threshold, so a hit glows. */
const FLASH_INTENSITY = 2.5;
/** The blimp's propellers (named in the model), and how fast they turn, radians per second. */
const PROPELLER_PREFIX = 'Blimp_prop';
const PROPELLER_SPIN = 25;
const NO_EMISSION = new Color('#000000');

interface Instance {
  root: Object3D;
  /** Materials the white hit flash applies to. */
  materials: MeshStandardMaterial[];
  tinted: MeshStandardMaterial[];
  flame: Object3D | null;
  propellers: Object3D[];
}

/** A copy of the model with its own materials, so each target can flash and be tinted separately. */
function instantiate(scene: Object3D): Instance {
  const root = scene.clone(true);
  const materials: MeshStandardMaterial[] = [];
  const tinted: MeshStandardMaterial[] = [];
  let flame: Object3D | null = null;
  const propellers: Object3D[] = [];
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    if (child.name.startsWith(PROPELLER_PREFIX)) propellers.push(child);
    const material = (child.material as MeshStandardMaterial).clone();
    child.material = material;
    if (material.name === FLAME_MATERIAL) {
      flame = child;
      return;
    }
    child.castShadow = true;
    materials.push(material);
    if (material.name === BALLOON_TINTED_MATERIAL) tinted.push(material);
  });
  return { root, materials, tinted, flame, propellers };
}

function TargetModel({ index, kind }: { index: number; kind: TargetKind }) {
  const { scene } = useGLTF(MODEL_URLS[kind], false);
  const instance = useMemo(() => instantiate(scene), [scene]);
  const group = useRef<Group>(null);
  const appliedColor = useRef('');
  const flashing = useRef(false);

  useFrame(({ clock }, delta) => {
    const target = targets[index];
    if (!group.current || !target) return;
    group.current.visible = target.alive;
    if (!target.alive) return;

    if (instance.flame) {
      // Two out-of-step waves make an irregular flicker; the index keeps balloons out of sync.
      const t = clock.elapsedTime * 9 + index * 1.3;
      instance.flame.scale.y = 0.7 + 0.45 * Math.abs(Math.sin(t) * Math.sin(t * 1.73));
    }
    // The propellers' hubs are their origins; they turn about the blimp's long axis (local z).
    for (const propeller of instance.propellers) propeller.rotation.z += PROPELLER_SPIN * delta;

    group.current.position.copy(target.position);
    group.current.rotation.y = target.heading;

    if (appliedColor.current !== target.color) {
      appliedColor.current = target.color;
      for (const material of instance.tinted) material.color.set(target.color);
    }
    const flash = target.flash > 0;
    if (flash !== flashing.current) {
      flashing.current = flash;
      for (const material of instance.materials) {
        material.emissive.copy(flash ? FLASH_COLOR : NO_EMISSION);
        material.emissiveIntensity = flash ? FLASH_INTENSITY : 1;
      }
    }
  });

  return (
    <group ref={group}>
      <primitive object={instance.root} />
    </group>
  );
}

// One model per target slot. The slot layout (kind per index) is the same every run.
export default function TargetModels() {
  const slots = useMemo(
    () => (Object.keys(TARGET_KINDS) as TargetKind[]).flatMap((kind) => Array.from({ length: TARGET_KINDS[kind].count }, () => kind)),
    []
  );
  return (
    <>
      {slots.map((kind, index) => (
        // A fixed list that never reorders: the slot index is its identity.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <TargetModel key={index} index={index} kind={kind} />
      ))}
    </>
  );
}

// Not Draco-compressed: false keeps drei from pointing its shared decoder at its CDN default.
for (const url of Object.values(MODEL_URLS)) useGLTF.preload(url, false);
