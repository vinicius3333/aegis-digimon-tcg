import { definitionOf } from "#api/engine/cards/cardData";
import { listDigimon } from "#api/engine/perks/listDigimon";
import type { PerkContext } from "#api/engine/perks/PerkContext";

type Params = PerkContext & { maxLevel: number };

export function listSmallDigimon({ maxLevel, ...context }: Params): string[] {
  return listDigimon(context).flatMap(({ topCard }) =>
    (definitionOf(topCard!).level ?? Infinity) <= maxLevel ? [topCard!.instanceId] : [],
  );
}
