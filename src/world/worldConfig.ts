// World units are metres. The terrain model spans about 6.8 x 6.8 x 1.1 model units; scaled up it
// becomes an island roughly 3 km across with peaks about 430 m above the sea.
export const TERRAIN_SCALE = 440;
/** Model-space height of the terrain's flat base, which becomes sea level. */
const TERRAIN_BASE_MODEL_HEIGHT = -0.97;
export const TERRAIN_OFFSET_Y = -TERRAIN_BASE_MODEL_HEIGHT * TERRAIN_SCALE;
export const SEA_LEVEL = 0;

/** Half the island's width, in metres. */
export const ISLAND_HALF_SIZE = 1500;
/** Past this distance from the centre the plane is steered back towards the island. */
export const BOUNDARY_RADIUS = 2600;

/** The P-51 model is authored in centimetres-ish units; this gives it an ~11 m wingspan. */
export const PLANE_MODEL_SCALE = 0.012;
