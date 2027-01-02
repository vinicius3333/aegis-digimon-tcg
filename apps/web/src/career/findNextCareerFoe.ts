import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { isCareerRegionCleared } from "@aegis/shared/career/isCareerRegionCleared";
import { isCareerRegionComplete } from "@aegis/shared/career/isCareerRegionComplete";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import { findNextRegionFoe } from "@/career/findNextRegionFoe";

type Params = { victories: readonly string[] };

export type NextCareerFoe = { region: CareerRegion; foe: CareerFoe; number: number };

export function findNextCareerFoe({ victories }: Params): NextCareerFoe | undefined {
  const regions = careerAreas.filter(
    (region) => isCareerRegionOpen({ region, victories }) && !isCareerRegionComplete({ region, victories }),
  );
  const uncleared = regions.filter((region) => !isCareerRegionCleared({ region, victories }));
  const region = uncleared.find((entry) => !entry.optional) ?? uncleared[0] ?? regions[0];
  const foe = region && findNextRegionFoe({ region, victories });
  return region && foe ? { region, foe, number: region.foes.indexOf(foe) + 1 } : undefined;
}
