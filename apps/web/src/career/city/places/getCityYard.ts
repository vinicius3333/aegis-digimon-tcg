import type { CityLot, CityPoint } from "@/career/city/places/CityLot";

const ASIDE = 1.5;
const AHEAD = 2.2;

export function getCityYard({ building, pedestal }: CityLot): CityPoint {
  return [building[0] - Math.sign(pedestal[0] - building[0]) * ASIDE, building[1] + AHEAD];
}
