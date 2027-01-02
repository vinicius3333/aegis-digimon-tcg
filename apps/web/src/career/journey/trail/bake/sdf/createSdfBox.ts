import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { centre: TrailVector; half: TrailVector; rounding?: number };

export function createSdfBox({ centre, half, rounding = 0 }: Params): SdfShape {
  return {
    measure: (x, y, z) => {
      const sideX = Math.abs(x - centre[0]) - half[0] + rounding;
      const sideY = Math.abs(y - centre[1]) - half[1] + rounding;
      const sideZ = Math.abs(z - centre[2]) - half[2] + rounding;
      const outside = Math.sqrt(Math.max(sideX, 0) ** 2 + Math.max(sideY, 0) ** 2 + Math.max(sideZ, 0) ** 2);
      return outside + Math.min(Math.max(sideX, sideY, sideZ), 0) - rounding;
    },
    bounds: {
      low: [centre[0] - half[0], centre[1] - half[1], centre[2] - half[2]],
      high: [centre[0] + half[0], centre[1] + half[1], centre[2] + half[2]],
    },
  };
}
