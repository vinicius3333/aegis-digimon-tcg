import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { isCareerRegionComplete } from "@aegis/shared/career/isCareerRegionComplete";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";

type Params = { victories: readonly string[] };

export type NextCareerFoe = { region: CareerRegion; foe: CareerFoe; number: number };

export function findNextCareerFoe({ victories }: Params): NextCareerFoe | undefined {
  const regions = careerAreas.filter(
    (region) => isCareerRegionOpen({ region, victories }) && !isCareerRegionComplete({ region, victories }),
  );
  const region = regions.find((entry) => !entry.optional) ?? regions[0];
  const index = region?.foes.findIndex((foe) => !victories.includes(foe.id)) ?? -1;
  const foe = region?.foes[index];
  return region && foe ? { region, foe, number: index + 1 } : undefined;
}
