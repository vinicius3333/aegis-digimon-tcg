import type { CareerRegion } from "#shared/career/CareerRegion";

type Params = { region: CareerRegion; victories: readonly string[] };

export function isCareerRegionComplete({ region, victories }: Params): boolean {
  return region.foes.every((foe) => victories.includes(foe.id));
}
