import type { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import type { CityLayers } from "@/career/city/backdrop/CityLayers";
import cityLayers from "@/career/city/backdrop/cityLayers.json";

const places = cityLayers as unknown as Readonly<
  Partial<Record<CityBackdropPlace, Record<"wide" | "tall", CityLayers>>>
>;

export function getCityLayers(place: CityBackdropPlace): Record<"wide" | "tall", CityLayers> | undefined {
  return places[place];
}
