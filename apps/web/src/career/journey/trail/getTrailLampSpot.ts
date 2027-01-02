import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import { trailLampShape } from "@/career/journey/trail/trailLampShape";
import type { TrailStop } from "@/career/journey/trail/TrailLayout";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

export function getTrailLampSpot(stop: TrailStop): TrailVector {
  const scale = stop.foe.boss ? trailStopShape.bossScale : 1;
  return [stop.x + trailLampShape.besideStop * scale, stop.y, stop.z - trailLampShape.behindStop];
}
