import { cityBuildings } from "@/career/city/bake/cityBuildings";
import { cityLots } from "@/career/city/places/cityLots";
import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { pickSurface } from "@/career/journey/trail/bake/pickSurface";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const SEAM = 0.08;

type Params = { surfaces: readonly BakedSurface[]; ground: readonly SplatPart[] };

function isInPlot({ position: [x, , z] }: BakedSplat): boolean {
  return cityLots.some(
    ({ id, plot }) =>
      id in cityBuildings &&
      x > plot.low[0] + SEAM &&
      x < plot.high[0] - SEAM &&
      z > plot.low[1] + SEAM &&
      z < plot.high[1] - SEAM,
  );
}

export function cutCityPlots({ surfaces, ground }: Params): BakedSurface[] {
  const isGround = new Set(ground);
  return surfaces.map((surface) =>
    isGround.has(surface.part) ? pickSurface({ surface, isKept: (splat) => !isInPlot(splat) }) : surface,
  );
}
