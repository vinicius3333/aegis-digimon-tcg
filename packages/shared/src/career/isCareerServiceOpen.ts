import { CareerService } from "#shared/career/CareerService";
import { findCareerFoe } from "#shared/career/findCareerFoe";
import { isCareerRegionCleared } from "#shared/career/isCareerRegionCleared";

type Params = { service: CareerService; victories: readonly string[] };

export function isCareerServiceOpen({ service, victories }: Params): boolean {
  const entry = Object.values(CareerService).find((candidate) => candidate.value === service);
  const region = findCareerFoe(entry?.foeId)?.region;
  return (
    entry !== undefined &&
    region !== undefined &&
    (victories.includes(entry.foeId) || isCareerRegionCleared({ region, victories }))
  );
}
