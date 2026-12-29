import { growSdfBounds } from "@/career/journey/trail/bake/sdf/growSdfBounds";
import { mergeSdfBounds } from "@/career/journey/trail/bake/sdf/mergeSdfBounds";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

type Params = { shapes: readonly SdfShape[]; softness: number };

export function blendSdfShapes({ shapes, softness }: Params): SdfShape {
  return {
    measure: (x, y, z) => {
      let nearest = shapes[0]!.measure(x, y, z);
      for (let index = 1; index < shapes.length; index += 1) {
        const next = shapes[index]!.measure(x, y, z);
        const overlap = Math.max(softness - Math.abs(nearest - next), 0) / softness;
        nearest = Math.min(nearest, next) - overlap * overlap * softness * 0.25;
      }
      return nearest;
    },
    bounds: growSdfBounds({ bounds: mergeSdfBounds(shapes.map((shape) => shape.bounds)), margin: softness * 0.25 }),
  };
}
