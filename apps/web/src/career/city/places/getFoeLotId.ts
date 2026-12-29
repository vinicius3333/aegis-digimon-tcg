import { CareerService } from "@aegis/shared/career/CareerService";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { CityLotId } from "@/career/city/places/CityLotId";
import { cityLots } from "@/career/city/places/cityLots";

type Params = { foeId: string };

export function getFoeLotId({ foeId }: Params): CityLotId | undefined {
  const service = Object.values(CareerService).find((entry) => entry.foeId === foeId);
  const homeId = service?.value ?? findCareerFoe(foeId)?.region.id;
  return cityLots.find(({ id }) => id === homeId)?.id;
}
