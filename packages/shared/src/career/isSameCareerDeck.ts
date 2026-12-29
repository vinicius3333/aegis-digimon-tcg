import type { CareerDeck } from "#shared/career/CareerContracts";

type CareerDeckDraft = Pick<CareerDeck, "name" | "mainDeck" | "eggDeck">;

type Params = { first: CareerDeckDraft; second: CareerDeckDraft };

type CardsParams = { first: readonly string[]; second: readonly string[] };

function hasSameCards({ first, second }: CardsParams): boolean {
  return first.length === second.length && [...first].sort().join() === [...second].sort().join();
}

export function isSameCareerDeck({ first, second }: Params): boolean {
  return (
    first.name === second.name &&
    hasSameCards({ first: first.mainDeck, second: second.mainDeck }) &&
    hasSameCards({ first: first.eggDeck, second: second.eggDeck })
  );
}
