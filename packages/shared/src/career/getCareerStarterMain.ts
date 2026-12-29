import { CareerScope } from "#shared/career/CareerScope";
import type { CareerShopStarterEntry } from "#shared/career/CareerShopStarter";
import { CareerStarter } from "#shared/career/CareerStarter";

type Params = { starter: CareerShopStarterEntry; scope: CareerScope };

const rankedCopies = new Map<string, number>([
  ["ST2-06", 4],
  ["ST2-10", 3],
  ["ST2-13", 1],
]);

export function getCareerStarterMain({ starter, scope }: Params): readonly (readonly [string, number])[] {
  if (scope !== CareerScope.LEAGUE.value || starter.value !== CareerStarter.GABUMON.value) {
    return starter.main;
  }
  return starter.main.map(([cardId, count]) => [cardId, rankedCopies.get(cardId) ?? count] as const);
}
