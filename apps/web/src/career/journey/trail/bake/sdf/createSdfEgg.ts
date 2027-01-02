import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { growSdfBounds } from "@/career/journey/trail/bake/sdf/growSdfBounds";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const NARROWING = 0.24;
const WIDTH = 0.76;
const SLOPE = 0.82;

type Params = { base: TrailVector; height: number };

export function createSdfEgg({ base, height }: Params): SdfShape {
  const half = height / 2;
  const centre: TrailVector = [base[0], base[1] + half, base[2]];
  const body = createSdfEllipsoid({ centre, radii: [half * WIDTH, half, half * WIDTH] });
  return {
    measure: (x, y, z) => {
      const rise = Math.min(1, Math.max(-1, (y - centre[1] + half * 0.25) / half));
      const squeeze = 1 / (1 - NARROWING * rise);
      return body.measure(centre[0] + (x - centre[0]) * squeeze, y, centre[2] + (z - centre[2]) * squeeze) * SLOPE;
    },
    bounds: growSdfBounds({ bounds: body.bounds, margin: half * 0.24 }),
  };
}
