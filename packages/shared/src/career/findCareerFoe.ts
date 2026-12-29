import { careerAreas } from "#shared/career/careerAreas";
import type { CareerFoe, CareerRegion } from "#shared/career/CareerRegion";

type Result = { region: CareerRegion; foe: CareerFoe };

export function findCareerFoe(foeId: unknown): Result | undefined {
  for (const region of careerAreas) {
    const foe = region.foes.find((entry) => entry.id === foeId);
    if (foe) {
      return { region, foe };
    }
  }
  return undefined;
}
