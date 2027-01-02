import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerRegions } from "@aegis/shared/career/careerRegions";

type CountParams = { regions: readonly CareerRegion[]; victories: readonly string[] };

type Params = { victories: readonly string[] };

type Result = { won: number; total: number; areaName?: string };

function countWins({ regions, victories }: CountParams): Result {
  const foes = regions.flatMap((region) => region.foes);
  return { won: foes.filter(({ id }) => victories.includes(id)).length, total: foes.length };
}

export function getCareerProgress({ victories }: Params): Result {
  const journey = countWins({ regions: careerRegions, victories });
  return journey.won < journey.total
    ? journey
    : { ...countWins({ regions: careerBackDimension, victories }), areaName: careerBackDimension[0]!.name };
}
