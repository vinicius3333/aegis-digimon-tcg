import type { CityLotId } from "@/career/city/places/CityLotId";
import type { cityScenes } from "@/career/city/stills/cityScenes";
import type { cityStages } from "@/career/city/stills/cityStages";

type Params = { name: CityLotId | (typeof cityScenes)[number] | (typeof cityStages)[number]["name"] };

export function getCityStillPath({ name }: Params): string {
  return `/career-trail/city/${name}.webp`;
}
