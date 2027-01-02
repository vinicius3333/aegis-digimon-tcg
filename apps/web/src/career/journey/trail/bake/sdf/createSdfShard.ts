import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const SHOULDER = 0.7;
const TAPER = 0.22;
const SLOPE = 0.86;

type Params = { base: TrailVector; height: number; radius: number; sides?: number; turn?: number };

export function createSdfShard({ base: [atX, atY, atZ], height, radius, sides = 6, turn = 0 }: Params): SdfShape {
  const slice = (Math.PI * 2) / sides;
  return {
    measure: (x, y, z) => {
      const rise = Math.min(1, Math.max(0, (y - atY) / height));
      const angle = Math.atan2(z - atZ, x - atX) + turn;
      const facet = Math.hypot(x - atX, z - atZ) * Math.cos(angle - Math.round(angle / slice) * slice);
      const reach = rise < SHOULDER ? 1 - TAPER * rise : (1 - TAPER * SHOULDER) * ((1 - rise) / (1 - SHOULDER));
      return Math.max(facet - radius * reach, atY - y, y - atY - height) * SLOPE;
    },
    bounds: {
      low: [atX - radius * 1.2, atY, atZ - radius * 1.2],
      high: [atX + radius * 1.2, atY + height, atZ + radius * 1.2],
    },
  };
}
