import type { TrailLayout } from "@/career/journey/trail/TrailLayout";

const BEFORE_FIRST = 20;
const BEYOND_LAST = 44;

type Params = { layout: TrailLayout; index: number };

export type TrailRegionReach = { start: number; end: number };

export function getTrailRegionReach({ layout, index }: Params): TrailRegionReach {
  const span = layout.regions[index]!;
  return {
    start: index === 0 ? -BEFORE_FIRST : span.start,
    end: index === layout.regions.length - 1 ? layout.stops.at(-1)!.distance + BEYOND_LAST : span.end,
  };
}
