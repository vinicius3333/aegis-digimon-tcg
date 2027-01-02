import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { shape: SdfShape; by: TrailVector };

export function shiftSdfShape({ shape, by }: Params): SdfShape {
  const { low, high } = shape.bounds;
  return {
    measure: (x, y, z) => shape.measure(x - by[0], y - by[1], z - by[2]),
    bounds: {
      low: [low[0] + by[0], low[1] + by[1], low[2] + by[2]],
      high: [high[0] + by[0], high[1] + by[1], high[2] + by[2]],
    },
  };
}
