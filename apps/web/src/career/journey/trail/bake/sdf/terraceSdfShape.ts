import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { growSdfBounds } from "@/career/journey/trail/bake/sdf/growSdfBounds";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

const SLOPE = 0.8;
const LIP = 0.16;

type Params = { shape: SdfShape; depth: number; pitch: number };

export function terraceSdfShape({ shape, depth, pitch }: Params): SdfShape {
  return {
    measure: (x, y, z) => {
      const distance = shape.measure(x, y, z);
      if (Math.abs(distance) > depth * 6) {
        return distance * SLOPE;
      }
      const level = y / pitch + getSplatNoise({ x: x * 0.4, y: 2, z: z * 0.4 }) * 1.6;
      const rise = level - Math.floor(level);
      const cut = rise < LIP ? 1 - rise / LIP : (rise - LIP) / (1 - LIP);
      return (distance + depth * cut * cut) * SLOPE;
    },
    bounds: growSdfBounds({ bounds: shape.bounds, margin: 0.02 }),
  };
}
