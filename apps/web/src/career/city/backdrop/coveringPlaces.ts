import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";

export const coveringPlaces: ReadonlySet<string> = new Set([
  CityBackdropPlace.ARENA.value,
  CityBackdropPlace.RANKED.value,
  CityBackdropPlace.STANDINGS.value,
  CityBackdropPlace.BACK_DIMENSION.value,
  ...careerRegions.map(({ id }) => id),
]);
