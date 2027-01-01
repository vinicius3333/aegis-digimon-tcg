import type { CareerRegion } from "#shared/career/CareerRegion";

type Params = { region: CareerRegion; victories: readonly string[] };

const skippableRivals = 1;

export function countRivalsBeforeBoss({ region, victories }: Params): number {
  const unbeaten = region.foes.filter((foe) => !foe.boss && !victories.includes(foe.id));
  return Math.max(0, unbeaten.length - skippableRivals);
}
