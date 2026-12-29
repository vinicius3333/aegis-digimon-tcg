import { careerAreas } from "#shared/career/careerAreas";
import type { CareerFoe, CareerRegion } from "#shared/career/CareerRegion";

type Params = { foe: CareerFoe; region: CareerRegion };

export function canBorrowCareerDeck({ foe, region }: Params): boolean {
  const lastArea = careerAreas.findIndex(({ format }) => format === foe.lendsUntil);
  return !foe.lendsUntil || careerAreas.findIndex(({ id }) => id === region.id) <= lastArea;
}
