import type { BufferGeometry, Material } from 'three';

interface DistantIsland {
  /** Compass bearing from the centre, degrees. */
  bearing: number;
  distance: number;
  /** Size relative to the main island. */
  scale: number;
  /** Turn around its own vertical axis, degrees. */
  spin: number;
}

// Copies of the island far out to sea (well past the play boundary), turned and resized so they
// don't look like copies. In the haze they read as a distant archipelago on the horizon. The
// geometry is in world space with sea level at y = 0, so scaling keeps them sitting in the sea.
const ISLANDS: DistantIsland[] = [
  { bearing: 20, distance: 7200, scale: 1.1, spin: 140 },
  { bearing: 75, distance: 9500, scale: 0.8, spin: 60 },
  { bearing: 130, distance: 6400, scale: 0.6, spin: 210 },
  { bearing: 185, distance: 8800, scale: 1.3, spin: 15 },
  { bearing: 240, distance: 6900, scale: 0.7, spin: 300 },
  { bearing: 300, distance: 10200, scale: 1.0, spin: 95 },
  { bearing: 335, distance: 5800, scale: 0.5, spin: 250 },
];

export default function DistantIslands({ geometry, material }: { geometry: BufferGeometry; material: Material }) {
  return (
    <>
      {ISLANDS.map(({ bearing, distance, scale, spin }) => {
        const angle = (bearing * Math.PI) / 180;
        return (
          <mesh
            key={bearing}
            geometry={geometry}
            material={material}
            position={[Math.sin(angle) * distance, 0, Math.cos(angle) * distance]}
            rotation={[0, (spin * Math.PI) / 180, 0]}
            scale={scale}
          />
        );
      })}
    </>
  );
}
