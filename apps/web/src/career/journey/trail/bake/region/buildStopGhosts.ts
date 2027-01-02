import { buildLampPostParts } from "@/career/journey/trail/bake/scenery/buildLampPostParts";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { getTrailLampSpot } from "@/career/journey/trail/getTrailLampSpot";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import type { TrailStop } from "@/career/journey/trail/TrailLayout";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

export function buildStopGhosts(stops: readonly TrailStop[]): SplatPart[] {
  return stops.flatMap((stop) => {
    const scale = stop.foe.boss ? trailStopShape.bossScale : 1;
    const at: TrailVector = [stop.x, stop.y, stop.z];
    const cardHalf = (trailStopShape.cardHeight * scale) / 2;
    const cardMiddle = stop.y + trailStopShape.pedestalHeight * scale + cardHalf;
    const shapes = [
      createSdfCylinder({ base: at, height: 0.2 * scale, radius: 1.62 * scale }),
      createSdfCylinder({ base: at, height: 0.4 * scale, radius: 1.3 * scale }),
      createSdfBox({ centre: [stop.x, cardMiddle, stop.z], half: [cardHalf * 0.715, cardHalf, 0.05] }),
    ];
    return [
      ...shapes.map((shape): SplatPart => ({ shape, paint: 0, isGhost: true })),
      ...placeSplatParts({ parts: buildLampPostParts().slice(0, 2), turn: 0, at: getTrailLampSpot(stop) }).map(
        (part) => ({ ...part, isGhost: true }),
      ),
    ];
  });
}
