import type { CareerDeck } from "@aegis/shared/career/CareerContracts";
import { isSameCareerDeck } from "@aegis/shared/career/isSameCareerDeck";

type Params = { journey: readonly CareerDeck[]; ranked: readonly CareerDeck[] };

export function listJourneyDecksForLeague({ journey, ranked }: Params): CareerDeck[] {
  return journey.filter((first) => !ranked.some((second) => isSameCareerDeck({ first, second })));
}
