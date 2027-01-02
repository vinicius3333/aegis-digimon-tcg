import type { TrailLayout } from "@/career/journey/trail/TrailLayout";

const BLEND_REACH = 4;

type Params = { layout: TrailLayout; distance: number };

export type TrailRegionBlend = { index: number; nextIndex: number; amount: number };

export function getTrailRegionBlend({ layout, distance }: Params): TrailRegionBlend {
  const last = layout.regions.length - 1;
  const found = layout.regions.findIndex((span) => distance < span.end);
  const index = found === -1 ? last : found;
  const nextIndex = Math.min(last, index + 1);
  const edge = layout.regions[index]!.end;
  const amount = Math.min(1, Math.max(0, (distance - (edge - BLEND_REACH)) / (BLEND_REACH * 2)));
  return { index, nextIndex, amount: nextIndex === index ? 0 : amount };
}
