import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { growSdfBounds } from "@/career/journey/trail/bake/sdf/growSdfBounds";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

type Params = { shape: SdfShape; depth: number; frequency: number };

export function roughenSdfShape({ shape, depth, frequency }: Params): SdfShape {
  return {
    measure: (x, y, z) => {
      const distance = shape.measure(x, y, z);
      if (Math.abs(distance) > depth * 6) {
        return distance;
      }
      return distance + depth * (getSplatNoise({ x: x * frequency, y: y * frequency, z: z * frequency }) * 2 - 1);
    },
    bounds: growSdfBounds({ bounds: shape.bounds, margin: depth }),
  };
}
