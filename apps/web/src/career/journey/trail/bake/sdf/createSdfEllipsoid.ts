import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { centre: TrailVector; radii: TrailVector };

export function createSdfEllipsoid({ centre, radii }: Params): SdfShape {
  const [centreX, centreY, centreZ] = centre;
  const [radiusX, radiusY, radiusZ] = radii;
  const inside = -Math.min(radiusX, radiusY, radiusZ);
  return {
    measure: (x, y, z) => {
      const acrossX = (x - centreX) / radiusX;
      const acrossY = (y - centreY) / radiusY;
      const acrossZ = (z - centreZ) / radiusZ;
      const reach = Math.sqrt(acrossX * acrossX + acrossY * acrossY + acrossZ * acrossZ);
      if (reach < 1e-6) {
        return inside;
      }
      const slope = Math.sqrt((acrossX / radiusX) ** 2 + (acrossY / radiusY) ** 2 + (acrossZ / radiusZ) ** 2);
      return (reach * (reach - 1)) / slope;
    },
    bounds: {
      low: [centreX - radiusX, centreY - radiusY, centreZ - radiusZ],
      high: [centreX + radiusX, centreY + radiusY, centreZ + radiusZ],
    },
  };
}
