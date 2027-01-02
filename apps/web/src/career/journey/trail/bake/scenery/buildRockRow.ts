import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { getSplatSpacing } from "@/career/journey/trail/bake/region/getSplatSpacing";
import type { RegionPoint, RegionSite } from "@/career/journey/trail/bake/region/RegionPlan";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import { terraceSdfShape } from "@/career/journey/trail/bake/sdf/terraceSdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type RockRow = { from: RegionPoint; to: RegionPoint; base: number; height: number; depth: number };

type Params = { row: RockRow; site: RegionSite };

export function buildRockRow({ row, site }: Params): SplatPart[] {
  const { random, paintRock } = site;
  const alongX = row.to[0] - row.from[0];
  const alongDistance = row.to[1] - row.from[1];
  const length = Math.hypot(alongX, alongDistance);
  const heading = Math.atan2(alongDistance, alongX);
  const parts: SplatPart[] = [];
  let travel = 0;
  while (travel < length) {
    const width = 1.9 + random() * 2.3;
    const middle = (travel + width / 2) / length;
    const [x, ground, z] = site.getSpot([
      row.from[0] + alongX * middle + (random() - 0.5) * 0.5,
      row.from[1] + alongDistance * middle + (random() - 0.5) * 0.5,
    ]);
    const height = row.height * (0.82 + random() * 0.32);
    const floor = ground + row.base - (row.base > 0 ? 0.6 : 0.5);
    const centre: TrailVector = [x, floor + height / 2, z];
    parts.push({
      shape: roughenSdfShape({
        shape: terraceSdfShape({
          shape: turnSdfShape({
            shape: createSdfBox({
              centre,
              half: [width / 2 + 0.12, height / 2, (row.depth * (0.88 + random() * 0.24)) / 2],
              rounding: 0.34,
            }),
            axis: "y",
            angle: heading + (random() - 0.5) * 0.3,
            pivot: centre,
          }),
          depth: 0.11,
          pitch: 1.15,
        }),
        depth: calmScenery.rockRoughness,
        frequency: 1.05,
      }),
      paint: paintRock,
      spacing: getSplatSpacing(Math.abs(x)) + 0.01,
    });
    travel += width;
  }
  return parts;
}
