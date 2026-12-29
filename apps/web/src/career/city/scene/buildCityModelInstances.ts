import type { CityPlace } from "@/career/city/places/CityPlace";
import { citySiteModel } from "@/career/city/places/citySiteModel";
import type { TrailKitInstance } from "@/career/journey/trail/scene/buildTrailKitInstances";

const PLAIN = "#ffffff";

type Params = { places: readonly CityPlace[] };

export function buildCityModelInstances({ places }: Params): TrailKitInstance[] {
  return places
    .filter(({ residents, nextName }) => residents.length === 0 && nextName)
    .map(({ lot: { building } }) => ({
      model: citySiteModel,
      position: [building[0], 0, building[1]],
      scale: 1,
      tint: PLAIN,
    }));
}
