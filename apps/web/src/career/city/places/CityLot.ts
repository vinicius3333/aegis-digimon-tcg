import type { CityLotId } from "@/career/city/places/CityLotId";

export type CityPoint = readonly [x: number, z: number];

export type CityLot = {
  id: CityLotId;
  building: CityPoint;
  turn: number;
  height: number;
  pedestal: CityPoint;
  plot: { low: CityPoint; high: CityPoint };
};
