import { pickRegionSpots } from "@/career/journey/trail/bake/region/pickRegionSpots";
import type { RegionPoint, RegionSite } from "@/career/journey/trail/bake/region/RegionPlan";
import type { SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";

const SINK = 0.05;
const HALF_WIDTH = 31;
const OPEN_VIEW = 7.4;

type Params = {
  site: RegionSite;
  models: readonly SplatModel[];
  count: number;
  apart: number;
  isAllowed?: (point: RegionPoint) => boolean;
};

export function plantTrees({ site, models, count, apart, isAllowed = () => true }: Params): SplatPlacement[] {
  return pickRegionSpots({
    site,
    count,
    halfWidth: HALF_WIDTH,
    trailRoom: 4,
    stopRoom: 4.6,
    apart,
    isAllowed: (point) => Math.abs(point[0]) > OPEN_VIEW && isAllowed(point),
  }).map((point) => {
    const [x, y, z] = site.getSpot(point);
    return {
      model: models[Math.floor(site.random() * models.length)]!,
      position: [x, y - SINK, z],
      scale: 0.82 + site.random() * 0.36,
    };
  });
}
