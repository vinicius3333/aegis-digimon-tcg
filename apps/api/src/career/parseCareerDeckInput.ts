import type { CareerDeckInput } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CardKind } from "@aegis/shared/schema/enums";

const maximumMainDeck = 60;
const maximumEggDeck = 5;

function isCardList(value: unknown, limit: number, eggs: boolean): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= limit &&
    value.every(
      (cardId) => typeof cardId === "string" && getCardDefinition(cardId)?.kinds.includes(CardKind.DigiEgg) === eggs,
    )
  );
}

export function parseCareerDeckInput(value: unknown): CareerDeckInput | undefined {
  const input = value as Partial<CareerDeckInput> | null;
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  if (
    !input ||
    !Object.values(CareerScope).some((scope) => scope.value === input.scope) ||
    name.length === 0 ||
    name.length > careerDeckLimits.nameLength ||
    (input.id !== undefined && typeof input.id !== "string") ||
    !isCardList(input.mainDeck, maximumMainDeck, false) ||
    !isCardList(input.eggDeck, maximumEggDeck, true)
  ) {
    return undefined;
  }
  return {
    scope: input.scope!,
    name,
    mainDeck: [...input.mainDeck],
    eggDeck: [...input.eggDeck],
    ...(input.id === undefined ? {} : { id: input.id }),
  };
}
