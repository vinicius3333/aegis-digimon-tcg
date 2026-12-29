import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { getSplatSpacing } from "@/career/journey/trail/bake/region/getSplatSpacing";
import type { RegionPoint, RegionSite } from "@/career/journey/trail/bake/region/RegionPlan";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import { terraceSdfShape } from "@/career/journey/trail/bake/sdf/terraceSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

export type Mesa = { point: RegionPoint; radius: number; height: number };

type Params = { mesa: Mesa; site: RegionSite };

export function buildMesaParts({ mesa: { point, radius, height }, site }: Params): SplatPart[] {
  const [x, y, z] = site.getSpot(point);
  const floor = y - 0.6;
  return [
    {
      shape: roughenSdfShape({
        shape: terraceSdfShape({
          shape: roughenSdfShape({
            shape: joinSdfShapes([
              createSdfCylinder({
                base: [x, floor, z],
                height: height * 0.36,
                radius: radius * 1.3,
                topRadius: radius,
              }),
              createSdfCylinder({
                base: [x, floor, z],
                height: height + 0.6,
                radius,
                topRadius: radius * 0.88,
                rounding: 0.2,
              }),
              createSdfCylinder({
                base: [x, floor + height - 0.7, z],
                height: 1.3,
                radius: radius * 0.97,
                rounding: 0.25,
              }),
            ]),
            depth: 0.34,
            frequency: 0.42,
          }),
          depth: 0.1,
          pitch: 1.9,
        }),
        depth: calmScenery.rockRoughness,
        frequency: 1.05,
      }),
      paint: site.paintRock,
      spacing: getSplatSpacing(Math.max(0, Math.abs(x) - radius * 1.8)) + 0.01,
    },
  ];
}
