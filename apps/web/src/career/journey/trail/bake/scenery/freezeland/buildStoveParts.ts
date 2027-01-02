import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfPath } from "@/career/journey/trail/bake/sdf/createSdfPath";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

export function buildStoveParts(): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.72, 0], half: [0.5, 0.46, 0.42], rounding: 0.1 }),
        createSdfBox({ centre: [0, 1.2, 0], half: [0.6, 0.06, 0.5] }),
        ...[-0.36, 0.36].flatMap((x) =>
          [-0.28, 0.28].map((z) =>
            createSdfCapsule({ from: [x, 0.35, z], to: [x * 1.15, -0.05, z * 1.15], radius: 0.06 }),
          ),
        ),
        createSdfPath({
          points: [
            [0.2, 1.1, -0.2],
            [0.2, 2.1, -0.2],
            [0.75, 2.3, -0.2],
            [0.75, 2.75, -0.2],
          ],
          radius: 0.13,
        }),
        createSdfCylinder({ base: [-0.18, 1.24, 0.1], height: 0.3, radius: 0.2 }),
      ]),
      paint: ({ normal }) => (normal[1] > 0.6 ? digitalPalette.dark[2] : digitalPalette.dark[0]),
      spacing: 0.042,
    },
    {
      shape: createSdfBox({ centre: [0, 0.68, 0.42], half: [0.32, 0.22, 0.04] }),
      paint: ({ position: [x] }) =>
        Math.abs(x * 6 - Math.round(x * 6)) < 0.2 ? digitalPalette.dark[0] : digitalPalette.lava[1],
      spacing: 0.034,
      kind: SplatKind.GLOW.value,
    },
  ];
}
