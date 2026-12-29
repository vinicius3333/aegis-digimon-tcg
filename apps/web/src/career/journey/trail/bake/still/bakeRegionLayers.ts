import { CityGlow } from "@/career/city/backdrop/CityGlow";
import { CityMotion } from "@/career/city/backdrop/CityMotion";
import { type BakedStillLayers, bakeStillLayers, type StillGlow } from "@/career/city/bake/still/bakeStillLayers";
import { pickStillTrees } from "@/career/city/bake/still/pickStillTrees";
import { findMovingBoxes } from "@/career/journey/trail/bake/still/findMovingBoxes";
import { renderTrailStill } from "@/career/journey/trail/bake/still/renderTrailStill";
import { stillLooks } from "@/career/journey/trail/bake/still/stillLooks";
import type { TrailStillKind } from "@/career/journey/trail/bake/still/TrailStillKind";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import { getTrailLampSpot } from "@/career/journey/trail/getTrailLampSpot";
import { loadSplatCloud } from "@/career/journey/trail/splat/loadSplatCloud";
import { SplatMotionKind } from "@/career/journey/trail/splat/SplatMotion";
import { trailLampShape } from "@/career/journey/trail/trailLampShape";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

const STANDING = 0.5;
const PEDESTAL_REACH = 1.2;

type Params = { container: HTMLElement; regionId: string; kind: TrailStillKind };

export async function bakeRegionLayers({ container, regionId, kind }: Params): Promise<BakedStillLayers> {
  const look = stillLooks[regionId];
  const { signal } = new AbortController();
  const [kit, far, region] = await Promise.all(
    ["trail-kit", "trail-far", look?.regionId ?? regionId].map((name) => loadSplatCloud({ name, signal })),
  );
  const facing = region!.motions
    .filter((motion) => motion.kind !== SplatMotionKind.SLIDE.value && Math.abs(motion.axis[1]) < STANDING)
    .map(({ bone }) => bone);
  return bakeStillLayers({
    show: renderTrailStill({ container, regionId, kind }),
    getCandidates: (camera) => [
      ...pickStillTrees({ groups: kit!.groups, placements: far!.placements, camera }).map((box) => ({
        motion: CityMotion.STILL.value,
        box,
        isTree: true,
      })),
      ...findMovingBoxes(region!).map((box) => ({
        motion: box.isGlowing && !facing.includes(box.bone!) ? CityMotion.BOB.value : CityMotion.STILL.value,
        box,
      })),
    ],
    glows: careerTrailLayout.stops.flatMap((stop): StillGlow[] => {
      const [x, y, z] = getTrailLampSpot(stop);
      const scale = stop.foe.boss ? trailStopShape.bossScale : 1;
      return [
        {
          glow: look?.lampGlow ?? CityGlow.AMBER.value,
          centre: [x - trailLampShape.armReach, y + trailLampShape.postHeight - 0.2, z],
          radius: 0.36,
        },
        {
          glow: CityGlow.RING.value,
          centre: [stop.x, stop.y + trailStopShape.pedestalHeight * scale, stop.z],
          radius: PEDESTAL_REACH * scale,
        },
      ];
    }),
  });
}
