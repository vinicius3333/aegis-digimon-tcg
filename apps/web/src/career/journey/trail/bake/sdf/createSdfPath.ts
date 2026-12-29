import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { points: readonly TrailVector[]; radius: number };

export function createSdfPath({ points, radius }: Params): SdfShape {
  return joinSdfShapes(points.slice(1).map((to, index) => createSdfCapsule({ from: points[index]!, to, radius })));
}
