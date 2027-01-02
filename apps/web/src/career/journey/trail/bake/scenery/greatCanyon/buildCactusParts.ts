import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const SKIN = [0x5d9a5a, 0x3f7c50, 0x7bb568] as const;
const BLOSSOM = 0xff7fa8;
const RIBS = 7;

type Params = { size: number };

export function buildCactusParts({ size }: Params): SplatPart[] {
  const top = 2.6 * size;
  const thick = 0.3 * size;
  const arms = [
    { side: -1, from: 0.95, to: 1.9 },
    { side: 1, from: 1.3, to: 2.25 },
  ].flatMap(({ side, from, to }) => {
    const elbow = side * 0.72 * size;
    return [
      createSdfCapsule({ from: [0, from * size, 0], to: [elbow, (from + 0.08) * size, 0], radius: thick * 0.66 }),
      createSdfCapsule({ from: [elbow, (from + 0.08) * size, 0], to: [elbow, to * size, 0], radius: thick * 0.66 }),
    ];
  });
  return [
    {
      shape: joinSdfShapes([createSdfCapsule({ from: [0, -0.2, 0], to: [0, top, 0], radius: thick }), ...arms]),
      paint: ({ position: [x], normal }) => {
        const rib = ((Math.atan2(normal[2], normal[0]) / Math.PI) * RIBS) % 1;
        if (Math.abs(rib) < 0.2) {
          return SKIN[1];
        }
        return normal[1] > 0.5 || x * normal[0] < 0 ? SKIN[2] : SKIN[0];
      },
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfSphere({ centre: [0.06, top + thick, 0.05], radius: 0.13 * size }),
        createSdfSphere({ centre: [0.72 * size, 2.45 * size, 0.05], radius: 0.1 * size }),
      ]),
      paint: BLOSSOM,
      spacing: 0.045,
    },
  ];
}
