import type { CityLotId } from "@/career/city/places/CityLotId";
import type { CityLotStage } from "@/career/city/places/CityLotStage";

type Params = { lotId: CityLotId; stage: CityLotStage };

export function getCityGroupName({ lotId, stage }: Params): string {
  return `${lotId}:${stage}`;
}
