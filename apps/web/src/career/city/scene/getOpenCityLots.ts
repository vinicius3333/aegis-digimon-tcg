import type { CityLot } from "@/career/city/places/CityLot";
import type { CityPlace } from "@/career/city/places/CityPlace";

type Params = { places: readonly CityPlace[] };

export function getOpenCityLots({ places }: Params): CityLot[] {
  return places.filter(({ residents, nextName }) => residents.length > 0 || nextName).map(({ lot }) => lot);
}
