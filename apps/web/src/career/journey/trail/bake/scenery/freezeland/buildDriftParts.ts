import { getSplatSpacing } from "@/career/journey/trail/bake/region/getSplatSpacing";
import type { RegionPoint, RegionSite } from "@/career/journey/trail/bake/region/RegionPlan";
import { icePalette } from "@/career/journey/trail/bake/scenery/freezeland/icePalette";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

export type Drift = { point: RegionPoint; width: number; height: number; depth: number };

type Params = { drift: Drift; site: RegionSite };

export function buildDriftParts({ drift: { point, width, height, depth }, site }: Params): SplatPart[] {
  const centre = site.getSpot(point);
  return [
    {
      shape: roughenSdfShape({
        shape: createSdfEllipsoid({ centre, radii: [width, height, depth] }),
        depth: 0.12,
        frequency: 0.55,
      }),
      paint: ({ normal }) => (normal[1] > 0.5 ? icePalette.snow[0] : icePalette.snow[1]),
      spacing: getSplatSpacing(Math.max(0, Math.abs(point[0]) - width)) + 0.01,
    },
  ];
}
