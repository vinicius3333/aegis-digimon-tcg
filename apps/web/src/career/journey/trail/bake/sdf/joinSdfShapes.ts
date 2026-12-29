import { isSdfBoundsBeyond } from "@/career/journey/trail/bake/sdf/isSdfBoundsBeyond";
import { mergeSdfBounds } from "@/career/journey/trail/bake/sdf/mergeSdfBounds";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

export function joinSdfShapes(shapes: readonly SdfShape[]): SdfShape {
  return {
    measure: (x, y, z) => {
      let nearest = Infinity;
      for (const shape of shapes) {
        if (!isSdfBoundsBeyond({ bounds: shape.bounds, x, y, z, reach: nearest })) {
          nearest = Math.min(nearest, shape.measure(x, y, z));
        }
      }
      return nearest;
    },
    bounds: mergeSdfBounds(shapes.map((shape) => shape.bounds)),
  };
}
