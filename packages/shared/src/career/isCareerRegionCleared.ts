import type { CareerRegion } from "#shared/career/CareerRegion";

type Params = { region: CareerRegion; victories: readonly string[] };

export function isCareerRegionCleared({ region, victories }: Params): boolean {
  return region.foes.every((foe) => !foe.boss || victories.includes(foe.id));
}
