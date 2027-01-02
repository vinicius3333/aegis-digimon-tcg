import type { CityLotId } from "@/career/city/places/CityLotId";
import type { StillView } from "@/career/journey/trail/bake/still/StillView";

export type CityStillFraming = {
  lot: CityLotId;
  hasTrophy?: boolean;
  wide: StillView;
  tall: StillView;
  tile?: StillView;
};
