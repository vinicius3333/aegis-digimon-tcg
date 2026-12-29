import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";

type Params = { body: SdfShape; hole: SdfShape };

export function carveSdfShape({ body, hole }: Params): SdfShape {
  return {
    measure: (x, y, z) => Math.max(body.measure(x, y, z), -hole.measure(x, y, z)),
    bounds: body.bounds,
  };
}
