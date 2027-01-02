import { cityPlaza } from "@/career/city/bake/cityPlaza";
import { CityLotId } from "@/career/city/places/CityLotId";
import { cityLots } from "@/career/city/places/cityLots";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

function getLotPlace(lotId: CityLotId): { origin: TrailVector; turn: number } {
  const { building, turn } = cityLots.find(({ id }) => id === lotId)!;
  return { origin: [building[0], 0, building[1]], turn };
}

const shop = getLotPlace(CityLotId.SHOP.value);
const [shopX, , shopZ] = shop.origin;

export const stillPlaces = {
  world: { origin: [0, 0, 0], turn: 0 },
  plaza: { origin: [cityPlaza.x, 0, cityPlaza.z], turn: 0 },
  shop,
  stall: { origin: [shopX - 3.4, 0, shopZ + 3.4], turn: 0.12 },
  vending: { origin: [shopX + 4.5, 0, shopZ + 1], turn: -0.1 },
  missions: getLotPlace(CityLotId.MISSIONS.value),
  lab: getLotPlace(CityLotId.LAB.value),
  arena: getLotPlace(CityLotId.ARENA.value),
  starters: getLotPlace(CityLotId.STARTERS.value),
} as const satisfies Readonly<Record<string, { origin: TrailVector; turn: number }>>;

export type StillPlace = keyof typeof stillPlaces;
