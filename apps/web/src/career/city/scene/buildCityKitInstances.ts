import type { CityPlace } from "@/career/city/places/CityPlace";
import { getCityYard } from "@/career/city/places/getCityYard";
import type { TrailKitInstance } from "@/career/journey/trail/scene/buildTrailKitInstances";
import type { SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import { trailStateColors } from "@/career/journey/trail/trailStateColors";

const PLAIN = "#ffffff";
const MARKER_SCALE = 1.35;

type Params = {
  places: readonly CityPlace[];
  placements: readonly SplatPlacement[];
};

export function buildCityKitInstances({ places, placements }: Params): TrailKitInstance[] {
  const markers = places
    .filter(({ nextName }) => nextName)
    .map(({ lot, residents }): TrailKitInstance => {
      const [x, z] = residents.length > 0 ? getCityYard(lot) : lot.building;
      return {
        model: SplatModel.MARKER.value,
        position: [x, 0, z],
        scale: MARKER_SCALE,
        tint: trailStateColors.current,
      };
    });
  return [...markers, ...placements.map((placement) => ({ ...placement, tint: PLAIN }))];
}
