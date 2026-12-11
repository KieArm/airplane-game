import { Environment, Sky } from '@react-three/drei';
import { SUN_DIRECTION, HAZE_COLOR } from '../../world/sun';

const SUN_POSITION: [number, number, number] = [SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z];
const SKY_DISTANCE = 10000;
const FOG_START = 1500;
const FOG_END = 14000;

function ArcticSky({ distance }: { distance: number }) {
  return (
    <Sky
      distance={distance}
      sunPosition={SUN_POSITION}
      turbidity={4}
      rayleigh={1.2}
      mieCoefficient={0.004}
      mieDirectionalG={0.85}
    />
  );
}

// The visible sky is a physical sky shader. The same sky is rendered once into the environment
// map, so reflections and ambient light on the plane, terrain and sea match it. This replaces the
// old 4k sky photo and 2k HDR.
export default function WorldSky() {
  return (
    <>
      <ArcticSky distance={SKY_DISTANCE} />
      <Environment frames={1} resolution={256}>
        <ArcticSky distance={500} />
      </Environment>
      <fog attach='fog' args={[HAZE_COLOR, FOG_START, FOG_END]} />
    </>
  );
}
