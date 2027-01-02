import { CardKind } from "@aegis/shared/schema/enums";
import { definitionOf } from "#api/engine/cards/cardData";
import type { PerkContext } from "#api/engine/perks/PerkContext";

type Params = PerkContext & { maxLevel: number };

export function listRescuable({ engine, seat, maxLevel }: Params): string[] {
  return [...(engine.state.players[seat]?.trash ?? [])]
    .filter((card) => {
      const { kinds, level } = definitionOf(card);
      return (
        kinds.includes(CardKind.Digimon) &&
        (level ?? Infinity) <= maxLevel &&
        engine.primitives.isPlayProhibited?.(seat, card.cardId, "play", "trash") !== true
      );
    })
    .map(({ instanceId }) => instanceId);
}
