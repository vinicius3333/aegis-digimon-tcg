import type { CareerRegion } from "#shared/career/CareerRegion";
import { listClosedCareerRegions } from "#shared/career/listClosedCareerRegions";
import { roguelikeRules } from "#shared/roguelike/roguelikeRules";

type Params = { region: CareerRegion; victories: readonly string[]; arenaWins: number };

export function countArenaWinsToRegion({ region, victories, arenaWins }: Params): number {
  const index = listClosedCareerRegions({ victories }).findIndex(({ id }) => id === region.id);
  return Math.max(0, (index + 1) * roguelikeRules.winsPerRegion - arenaWins);
}
