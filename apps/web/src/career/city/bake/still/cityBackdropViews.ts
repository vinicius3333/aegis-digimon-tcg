import type { CityStillFraming } from "@/career/city/bake/still/CityStillFraming";
import { cityStillViews } from "@/career/city/bake/still/cityStillViews";
import { CityLotId } from "@/career/city/places/CityLotId";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const AT = [0.5, 0.24] as const;
const stall: { eye: TrailVector; aim: TrailVector; at: typeof AT } = {
  eye: [-12, 3.4, 22],
  aim: [-3.4, 1.5, 3.4],
  at: AT,
};

export const cityBackdropViews: Readonly<Record<string, CityStillFraming>> = {
  arena: cityStillViews.arena!,
  ranked: cityStillViews.ranked!,
  standings: cityStillViews.standings!,
  shop: {
    lot: CityLotId.SHOP.value,
    wide: { ...stall, fieldOfView: 31 },
    tall: { ...stall, fieldOfView: 48.7 },
  },
  lab: {
    lot: CityLotId.LAB.value,
    wide: { eye: [7, 2, 10], aim: [-0.9, 1.8, 0], fieldOfView: 54, at: [0.815, 0.29] },
    tall: { eye: [-10.5, 3.8, 16], aim: [-1.5, 1.8, 0], fieldOfView: 72, at: [0.63, 0.24] },
  },
  decks: {
    lot: CityLotId.STARTERS.value,
    wide: { eye: [4, 3.6, 14], aim: [0, 1.9, 0], fieldOfView: 35, at: [0.5, 0.32] },
    tall: { eye: [8, 4.6, 17], aim: [0, 1.7, 0], fieldOfView: 52, at: [0.5, 0.31] },
  },
};
