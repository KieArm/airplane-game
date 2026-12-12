import type { TreePlacement } from './forest';
import { TREE_MODEL_HEIGHT } from './forest';

// The island's trees as solid obstacles. Each tree is treated as a cone a little narrower than the
// drawn tree, so clipping a branch tip is forgiven but flying into the trunk is not. Trees are
// bucketed into a grid, so a query only looks at the few trees in one cell.

/** Collision cone's base radius at scale 1, metres (the drawn tree's widest tier is 3.2). */
const COLLISION_RADIUS = 2.4;
/** The cone's tip, as a fraction of the drawn tree's height. */
const COLLISION_TOP = 0.95;
const CELL_SIZE = 16;

let cells = new Map<number, TreePlacement[]>();

function cellKey(i: number, j: number): number {
  // Grid indices stay well within +-2^15 for a world a few km across.
  return (i + 32768) * 65536 + (j + 32768);
}

/** Registers the trees to collide with (null clears them). */
export function setTreeObstacles(trees: readonly TreePlacement[] | null): void {
  cells = new Map();
  if (!trees) return;
  for (const tree of trees) {
    const radius = COLLISION_RADIUS * tree.scale;
    // Added to every cell the cone's footprint touches, so a query checks one cell only.
    for (let i = Math.floor((tree.x - radius) / CELL_SIZE); i <= Math.floor((tree.x + radius) / CELL_SIZE); i++) {
      for (let j = Math.floor((tree.z - radius) / CELL_SIZE); j <= Math.floor((tree.z + radius) / CELL_SIZE); j++) {
        const key = cellKey(i, j);
        const bucket = cells.get(key);
        if (bucket) bucket.push(tree);
        else cells.set(key, [tree]);
      }
    }
  }
}

/**
 * Highest tree surface within `reach` metres (horizontally) of x/z, or null if no tree is that
 * close. A reach of 0 is the surface right at x/z (a bullet); the plane passes its own size.
 */
export function treeHeight(x: number, z: number, reach = 0): number | null {
  let highest: number | null = null;
  for (let i = Math.floor((x - reach) / CELL_SIZE); i <= Math.floor((x + reach) / CELL_SIZE); i++) {
    for (let j = Math.floor((z - reach) / CELL_SIZE); j <= Math.floor((z + reach) / CELL_SIZE); j++) {
      const bucket = cells.get(cellKey(i, j));
      if (!bucket) continue;
      for (const tree of bucket) {
        const radius = COLLISION_RADIUS * tree.scale;
        // The nearest point of the reach to the trunk: the cone is highest there.
        const distance = Math.max(Math.hypot(x - tree.x, z - tree.z) - reach, 0);
        if (distance >= radius) continue;
        const h = tree.y + TREE_MODEL_HEIGHT * COLLISION_TOP * tree.scale * (1 - distance / radius);
        highest = highest === null ? h : Math.max(highest, h);
      }
    }
  }
  return highest;
}
