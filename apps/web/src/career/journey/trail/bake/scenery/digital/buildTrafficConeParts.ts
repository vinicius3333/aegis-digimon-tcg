import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

export function buildTrafficConeParts(): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.04, 0], half: [0.27, 0.06, 0.27] }),
        createSdfCylinder({ base: [0, 0, 0], height: 0.74, radius: 0.2, topRadius: 0.05 }),
      ]),
      paint: ({ position: [, y] }) => ((y > 0.28 && y < 0.42) || (y > 0.54 && y < 0.63) ? 0xf4f0e8 : 0xf2662c),
      spacing: 0.034,
    },
  ];
}
