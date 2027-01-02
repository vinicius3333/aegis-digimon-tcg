import { getCityPlotEdgeDistance } from "@/career/city/bake/getCityPlotEdgeDistance";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { getRamp } from "@/career/journey/trail/bake/region/getRamp";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const FEATHER = { from: 0.1, to: 1.3 } as const;

type Params = { surfaces: readonly BakedSurface[]; ground: readonly SplatPart[] };

export function softenCityPlotEdges({ surfaces, ground }: Params): BakedSurface[] {
  const isGround = new Set(ground);
  return surfaces.map((surface) =>
    isGround.has(surface.part)
      ? {
          ...surface,
          splats: surface.splats.map((splat) => {
            const [x, , z] = splat.position;
            const share = getRamp({ ...FEATHER, value: getCityPlotEdgeDistance({ x, z }) });
            return { ...splat, sun: 1 - (1 - splat.sun) * share, openness: 1 - (1 - splat.openness) * share };
          }),
        }
      : surface,
  );
}
