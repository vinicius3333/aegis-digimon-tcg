import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

const HALF_THICKNESS = 0.035;
const LAP = 0.02;
const SCALLOP = 0.47;

type Params = { half: number; top: number; front: number; stripe: number; straight?: number };

export function createSdfValance({ half, top, front, stripe, straight = 0.12 }: Params): SdfShape {
  return {
    measure: (x, y, z) => {
      const turn = x / stripe + 40;
      const across = (turn - Math.floor(turn) - 0.5) * stripe;
      const drop = Math.hypot(across, Math.min(0, y - top + straight)) - stripe * SCALLOP;
      return Math.max(Math.abs(x) - half, y - top - LAP, drop, Math.abs(z - front) - HALF_THICKNESS);
    },
    bounds: {
      low: [-half, top - straight - stripe / 2 - LAP, front - HALF_THICKNESS - 0.015],
      high: [half, top + 2 * LAP, front + HALF_THICKNESS + 0.015],
    },
  };
}
