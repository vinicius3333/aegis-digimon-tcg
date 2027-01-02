import type { CareerDeckSnapshot } from "@aegis/shared/career/CareerContracts";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { isDeepStrictEqual } from "node:util";
import { CareerError } from "#api/career/CareerError";

type Params = { deck: CareerDeckSnapshot | undefined; expectedDeck: unknown };

export function requireCareerDeckSnapshot({ deck, expectedDeck }: Params): void {
  if (!deck) {
    throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
  }
  const { name, mainDeck, eggDeck } = deck;
  if (!isDeepStrictEqual({ name, mainDeck, eggDeck }, expectedDeck)) {
    throw new CareerError(CareerErrorCode.COLLECTION_CHANGED.value);
  }
}
