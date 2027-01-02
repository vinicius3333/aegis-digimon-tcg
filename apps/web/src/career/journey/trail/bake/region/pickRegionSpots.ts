import type { RegionPoint, RegionSite } from "@/career/journey/trail/bake/region/RegionPlan";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";

const ATTEMPTS = 14;

type Params = {
  site: RegionSite;
  count: number;
  halfWidth: number;
  trailRoom: number;
  stopRoom?: number;
  apart?: number;
  isAllowed?: (point: RegionPoint) => boolean;
};

export function pickRegionSpots({
  site,
  count,
  halfWidth,
  trailRoom,
  stopRoom = 2.6,
  apart = 0.8,
  isAllowed = () => true,
}: Params): RegionPoint[] {
  const { reach, origin, random, ground } = site;
  const spots: RegionPoint[] = [];
  for (let attempt = 0; attempt < count * ATTEMPTS && spots.length < count; attempt += 1) {
    const x = (random() - 0.5) * 2 * halfWidth;
    const distance = reach.start + 0.6 + random() * (reach.end - reach.start - 1.2);
    const point: RegionPoint = [x, distance - origin];
    const isClear =
      !ground.isBefore(x, distance) &&
      ground.getTrailGap(x, distance) > trailRoom &&
      careerTrailLayout.stops.every((stop) => Math.hypot(stop.x - x, stop.distance - distance) > stopRoom) &&
      spots.every((spot) => Math.hypot(spot[0] - x, spot[1] - point[1]) > apart) &&
      isAllowed(point);
    if (isClear) {
      spots.push(point);
    }
  }
  return spots;
}
