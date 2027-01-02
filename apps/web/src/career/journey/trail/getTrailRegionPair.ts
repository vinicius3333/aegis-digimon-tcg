import type { TrailLayout } from "@/career/journey/trail/TrailLayout";

const SEEN_BEHIND = 12.5;

type Params = { layout: TrailLayout; stopIndex: number };

export function getTrailRegionPair({ layout, stopIndex }: Params): readonly string[] {
  const stop = layout.stops[stopIndex]!;
  const span = layout.regions[stop.regionIndex]!;
  const step = stop.distance - span.start < SEEN_BEHIND ? -1 : 1;
  const neighbour = layout.regions[span.index + step] ?? layout.regions[span.index - step];
  return [span, neighbour].flatMap((entry) => (entry ? [entry.region.id] : []));
}
