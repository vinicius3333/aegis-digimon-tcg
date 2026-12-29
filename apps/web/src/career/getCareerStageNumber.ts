import { careerRegions } from "@aegis/shared/career/careerRegions";
import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";

type Params = { region: CareerRegion; foe: CareerFoe };

export function getCareerStageNumber({ region, foe }: Params): string {
  if (region.isPostgame) {
    return `${careerRegions.length + 1}-${careerBackDimension.findIndex(({ id }) => id === region.id) + 1}`;
  }
  const regionNumber = careerRegions.findIndex(({ id }) => id === region.id) + 1;
  return `${regionNumber}-${region.foes.indexOf(foe) + 1}`;
}
