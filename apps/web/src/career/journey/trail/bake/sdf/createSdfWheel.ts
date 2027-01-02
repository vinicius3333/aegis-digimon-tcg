import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

const SLOPE = 0.8;
const TOOTH_SHARPNESS = 2.2;

export type SdfWheel = {
  radius: number;
  width: number;
  rim: number;
  hub: number;
  spokes: number;
  spokeWidth: number;
  teeth?: number;
  toothDepth?: number;
};

export function createSdfWheel({
  radius,
  width,
  rim,
  hub,
  spokes,
  spokeWidth,
  teeth = 0,
  toothDepth = 0,
}: SdfWheel): SdfShape {
  const reach = radius + toothDepth;
  const slice = (Math.PI * 2) / spokes;
  return {
    measure: (x, y, z) => {
      const across = Math.hypot(x, y);
      const turn = Math.atan2(y, x);
      const tooth = Math.min(1, Math.max(-1, Math.cos(turn * teeth) * TOOTH_SHARPNESS));
      const outside = across - radius - (toothDepth * (tooth + 1)) / 2;
      const ring = Math.max(outside, radius - rim - across);
      const aside = turn - Math.round(turn / slice) * slice;
      const spoke = Math.max(Math.abs(across * Math.sin(aside)) - spokeWidth / 2, across - radius + rim / 2);
      return Math.max(Math.min(ring, across - hub, spoke), Math.abs(z) - width / 2) * SLOPE;
    },
    bounds: { low: [-reach, -reach, -width / 2], high: [reach, reach, width / 2] },
  };
}
