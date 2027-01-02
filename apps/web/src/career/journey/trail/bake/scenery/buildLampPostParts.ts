import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfPath } from "@/career/journey/trail/bake/sdf/createSdfPath";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { trailLampShape } from "@/career/journey/trail/trailLampShape";

export function buildLampPostParts(): SplatPart[] {
  const { postHeight, armReach } = trailLampShape;
  const top = postHeight - 0.12;
  return [
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, -0.2, 0], height: postHeight - 0.2, radius: 0.1, topRadius: 0.065 }),
        createSdfPath({
          points: [
            [0, postHeight - 0.45, 0],
            [-armReach * 0.18, top - 0.04, 0],
            [-armReach * 0.55, top + 0.06, 0],
          ],
          radius: 0.06,
        }),
        createSdfEllipsoid({ centre: [-armReach, top + 0.05, 0], radii: [0.42, 0.12, 0.2] }),
      ]),
      paint: ({ normal }) => (normal[1] > 0.55 ? digitalPalette.enamel[1] : digitalPalette.enamel[2]),
      spacing: 0.038,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, -0.1, 0], height: 0.34, radius: 0.2, rounding: 0.05 }),
        createSdfBox({ centre: [0, 0.95, 0.1], half: [0.12, 0.2, 0.07], rounding: 0.02 }),
      ]),
      paint: ({ normal }) => (normal[1] > 0.5 ? digitalPalette.dark[2] : digitalPalette.dark[0]),
      spacing: 0.038,
    },
    {
      shape: createSdfEllipsoid({ centre: [-armReach, top - 0.05, 0.02], radii: [0.36, 0.13, 0.19] }),
      paint: ({ normal }) => (normal[1] < -0.3 ? propPalette.lampCore : propPalette.lampGlass),
      spacing: 0.036,
      kind: SplatKind.GLOW.value,
    },
  ];
}
