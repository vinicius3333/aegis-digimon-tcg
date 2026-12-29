import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { centre: TrailVector; radius: number };

export function createSdfSphere({ centre, radius }: Params): SdfShape {
  const [centreX, centreY, centreZ] = centre;
  return {
    measure: (x, y, z) => Math.sqrt((x - centreX) ** 2 + (y - centreY) ** 2 + (z - centreZ) ** 2) - radius,
    bounds: createSdfEllipsoid({ centre, radii: [radius, radius, radius] }).bounds,
  };
}
