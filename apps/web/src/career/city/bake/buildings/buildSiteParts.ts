import { cityTones } from "@/career/city/bake/cityTones";
import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { buildBarrierParts } from "@/career/journey/trail/bake/scenery/digital/buildBarrierParts";
import { buildRoadSignParts } from "@/career/journey/trail/bake/scenery/digital/buildRoadSignParts";
import { buildTrafficConeParts } from "@/career/journey/trail/bake/scenery/digital/buildTrafficConeParts";
import { SignFace } from "@/career/journey/trail/bake/scenery/digital/SignFace";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const RADIUS = 2.2;
const RIM = 0.16;

export function buildSiteParts(): SplatPart[] {
  const barrier = buildBarrierParts({ length: 1.9 });
  return [
    {
      shape: createSdfCylinder({ base: [0, -0.1, 0], height: 0.17, radius: RADIUS, rounding: 0.05 }),
      paint: ({ position: [x, , z] }) => {
        const patch = getSplatNoise({ x: x * 0.9, y: 6, z: z * 0.9 });
        if (Math.hypot(x, z) > RADIUS - RIM - patch * 0.12) {
          return cityTones.soilEdge;
        }
        return patch > 0.55 ? cityTones.soil[1] : cityTones.soil[0];
      },
      spacing: 0.07,
    },
    ...placeSplatParts({ parts: barrier, turn: 0.55, at: [-1.05, 0.06, -1.05] }),
    ...placeSplatParts({ parts: barrier, turn: -0.55, at: [1.05, 0.06, -1.05] }),
    ...placeSplatParts({
      parts: buildRoadSignParts({ height: 2.7, face: SignFace.DRILL.value }),
      turn: 0,
      at: [1.15, 0.06, -1.5],
    }),
    ...placeSplatParts({ parts: buildTrafficConeParts(), turn: 0, at: [-1.6, 0.06, 0.35] }),
    ...placeSplatParts({ parts: buildTrafficConeParts(), turn: 0, at: [1.6, 0.06, 0.35] }),
  ];
}
