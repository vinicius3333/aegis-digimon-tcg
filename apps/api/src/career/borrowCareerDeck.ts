import { requireCareerDeckSnapshot } from "#api/career/requireCareerDeckSnapshot";
import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { randomUUID } from "node:crypto";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { getCareerDeckProblem } from "@aegis/shared/career/getCareerDeckProblem";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerError } from "#api/career/CareerError";
import { careerRecords } from "#api/career/careerRecords";
import { countCareerCards } from "#api/career/countCareerCards";
import type { Queryable } from "#api/db/migrator";

type Params = {
  db: Queryable;
  accountId: string;
  deckId: unknown;
  accountDeckId: unknown;
  expectedDeck: unknown;
  now: number;
};

export async function borrowCareerDeck({
  db,
  accountId,
  deckId,
  accountDeckId,
  expectedDeck,
  now,
}: Params): Promise<CareerCollection> {
  const journey = await careerRecords.readCollection({ db, accountId, scope: CareerScope.JOURNEY.value });
  const deck =
    typeof accountDeckId === "string"
      ? await careerRecords.readAccountDeck({ db, accountId, deckId: accountDeckId })
      : journey.decks.find(({ id }) => id === deckId);
  if (!deck) {
    throw new CareerError(CareerErrorCode.INVALID.value);
  }
  const { name, mainDeck, eggDeck } = deck;
  const cardIds = [...mainDeck, ...eggDeck];
  const format = CareerLeagueBand.STANDARD.value;
  if (getCareerDeckProblem({ deck, owned: journey.cards, format })) {
    throw new CareerError(CareerErrorCode.INVALID.value);
  }
  requireCareerDeckSnapshot({ deck, expectedDeck });
  return {
    cards: countCareerCards(cardIds),
    packs: {},
    decks: [{ id: randomUUID(), name: name.slice(0, careerDeckLimits.nameLength), mainDeck, eggDeck, updatedAt: now }],
  };
}
