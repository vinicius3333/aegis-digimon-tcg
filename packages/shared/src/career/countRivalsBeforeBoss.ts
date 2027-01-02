import type { CareerRegion } from "#shared/career/CareerRegion";

type Params = { region: CareerRegion; victories: readonly string[] };

const rivalsToBeat = 1;

export function countRivalsBeforeBoss({ region, victories }: Params): number {
  const rivals = region.foes.filter((foe) => !foe.boss);
  const beaten = rivals.filter((foe) => victories.includes(foe.id)).length;
  return Math.max(0, Math.min(rivalsToBeat, rivals.length) - beaten);
}
