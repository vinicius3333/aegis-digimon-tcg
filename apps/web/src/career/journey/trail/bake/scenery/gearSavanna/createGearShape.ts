import { gearWidths } from "@/career/journey/trail/bake/scenery/gearSavanna/gearWidths";
import type { SdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

const TOOTH_FILL = 0.62;
const TOOTH_TAPER = 0.34;
const SLOPE = 0.95;

function getSpread(turn: number, count: number): number {
  const slice = (Math.PI * 2) / count;
  return turn - Math.round(turn / slice) * slice;
}

export function createGearShape({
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
  const half = width / 2;
  const foot = (Math.PI * radius * TOOTH_FILL) / Math.max(1, teeth);
  const lean = (foot * TOOTH_TAPER) / Math.max(0.01, toothDepth);
  return {
    measure: (x, y, z) => {
      const across = Math.hypot(x, y);
      const turn = Math.atan2(y, x);
      const deep = Math.abs(z);
      const ring = Math.max(across - radius, radius - rim - across, deep - half);
      const cap = Math.max(across - hub, deep - half * gearWidths.hub);
      const spokeTurn = getSpread(turn, spokes);
      const spoke = Math.max(
        Math.abs(across * Math.sin(spokeTurn)) - spokeWidth / 2,
        across - radius + rim / 2,
        deep - half * gearWidths.web,
      );
      const body = Math.min(ring, cap, spoke);
      if (teeth === 0) {
        return body * SLOPE;
      }
      const toothTurn = getSpread(turn, teeth);
      const out = across * Math.cos(toothTurn);
      const aside = Math.abs(across * Math.sin(toothTurn));
      const tooth = Math.max(
        aside - foot + (out - radius) * lean,
        out - reach,
        radius - rim / 2 - out,
        deep - half * gearWidths.tooth,
      );
      return Math.min(body, tooth) * SLOPE;
    },
    bounds: { low: [-reach, -reach, -half * gearWidths.hub], high: [reach, reach, half * gearWidths.hub] },
  };
}
