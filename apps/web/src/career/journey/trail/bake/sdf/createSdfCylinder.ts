import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { base: TrailVector; height: number; radius: number; topRadius?: number; rounding?: number };

export function createSdfCylinder({ base, height, radius, topRadius = radius, rounding = 0 }: Params): SdfShape {
  const reach = Math.max(radius, topRadius);
  const slope = Math.cos(Math.atan2(Math.abs(radius - topRadius), height));
  return {
    measure: (x, y, z) => {
      const rise = Math.min(1, Math.max(0, (y - base[1]) / height));
      const side = (Math.hypot(x - base[0], z - base[2]) - (radius + (topRadius - radius) * rise)) * slope + rounding;
      const cap = Math.abs(y - base[1] - height / 2) - height / 2 + rounding;
      return Math.min(Math.max(side, cap), 0) + Math.hypot(Math.max(side, 0), Math.max(cap, 0)) - rounding;
    },
    bounds: {
      low: [base[0] - reach, base[1], base[2] - reach],
      high: [base[0] + reach, base[1] + height, base[2] + reach],
    },
  };
}
