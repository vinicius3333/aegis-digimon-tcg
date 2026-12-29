import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { getTrailPoint } from "@/career/journey/trail/getTrailPoint";
import type { TrailLayout, TrailRegionSpan, TrailStop } from "@/career/journey/trail/TrailLayout";
import { trailPathShape } from "@/career/journey/trail/trailPathShape";

const REGION_GAP_STEPS = 2;
const LEAD_IN = 36;
const LEAD_OUT = 36;

type Params = { regions: readonly CareerRegion[] };

export function buildTrailLayout({ regions }: Params): TrailLayout {
  const stops: TrailStop[] = [];
  let step = -1;
  regions.forEach((region, regionIndex) => {
    step += regionIndex === 0 ? 0 : REGION_GAP_STEPS - 1;
    region.foes.forEach((foe, foeIndex) => {
      step += 1;
      const distance = step * trailPathShape.stopGap;
      stops.push({
        ...getTrailPoint({ distance }),
        index: stops.length,
        distance,
        foe,
        region,
        regionIndex,
        number: foeIndex + 1,
      });
    });
  });
  const distance = step * trailPathShape.stopGap;
  const start = -LEAD_IN;
  const end = distance + LEAD_OUT;
  const spans: TrailRegionSpan[] = regions.map((region, index) => {
    const own = stops.filter((stop) => stop.regionIndex === index);
    const firstStop = own[0]?.index ?? 0;
    const lastStop = own.at(-1)?.index ?? firstStop;
    const previous = stops[firstStop - 1];
    const next = stops[lastStop + 1];
    return {
      region,
      index,
      start: previous ? (previous.distance + stops[firstStop]!.distance) / 2 : start,
      end: next ? (next.distance + stops[lastStop]!.distance) / 2 : end,
      firstStop,
      lastStop,
    };
  });
  return { stops, regions: spans, start, end };
}
