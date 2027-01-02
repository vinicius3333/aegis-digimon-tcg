import type { CareerRoute } from "@/career/CareerRoute";
import type { CityLot } from "@/career/city/places/CityLot";

type CityResident = { name: string; cardId: string; foeId?: string };

export type CityPlace = {
  lot: CityLot;
  residents: readonly CityResident[];
  name?: string;
  cardId?: string;
  route?: CareerRoute;
  nextName?: string;
  isComplete?: boolean;
};
