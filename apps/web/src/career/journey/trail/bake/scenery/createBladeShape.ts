import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const SIDES = [0.5, 2.6, 4.7].map((turn) => [Math.cos(turn), Math.sin(turn)] as const);
const TAPER = 0.55;

type Params = { from: TrailVector; to: TrailVector; radius: number };

export function createBladeShape({ from, to, radius }: Params): SdfShape {
  const tall = to[1] - from[1];
  const leanX = (to[0] - from[0]) / tall;
  const leanZ = (to[2] - from[2]) / tall;
  const slope = 1 / Math.hypot(1, Math.hypot(leanX, leanZ) + radius / tall);
  return {
    measure: (x, y, z) => {
      const rise = y - from[1];
      const offsetX = x - from[0] - leanX * rise;
      const offsetZ = z - from[2] - leanZ * rise;
      const reach = Math.max(...SIDES.map(([sideX, sideZ]) => offsetX * sideX + offsetZ * sideZ));
      return Math.max((reach - radius * (1 - (TAPER * rise) / tall)) * slope, -rise, rise - tall);
    },
    bounds: {
      low: [Math.min(from[0], to[0]) - radius * 2, from[1], Math.min(from[2], to[2]) - radius * 2],
      high: [Math.max(from[0], to[0]) + radius * 2, to[1], Math.max(from[2], to[2]) + radius * 2],
    },
  };
}
