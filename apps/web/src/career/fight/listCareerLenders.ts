import { canBorrowCareerDeck } from "@aegis/shared/career/canBorrowCareerDeck";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";

type Params = { region: CareerRegion; victories: readonly string[] };

export function listCareerLenders({ region, victories }: Params): CareerFoe[] {
  const reached = careerAreas.slice(0, careerAreas.findIndex((entry) => entry.id === region.id) + 1);
  return reached
    .flatMap((entry) => entry.foes)
    .filter((foe) => victories.includes(foe.id) && canBorrowCareerDeck({ foe, region }));
}
