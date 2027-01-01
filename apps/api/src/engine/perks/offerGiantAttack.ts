import { Perk } from "@aegis/shared/roguelike/Perk";
import type { Permanent } from "@aegis/shared/schema/Permanent";
import { definitionOf } from "#api/engine/cards/cardData";
import type { PerkContext } from "#api/engine/perks/PerkContext";

type Params = PerkContext & { permanent: Permanent };

export async function offerGiantAttack({ engine, seat, permanent }: Params): Promise<void> {
  const { topCard, permanentId } = permanent;
  const rival = seat === 0 ? 1 : 0;
  const { cardId } = topCard!;
  const level = definitionOf(cardId).level ?? 0;
  if (level < Perk.GIANTS_HOUR.numbers.level || engine.memory.memoryFor(rival) < 1) {
    return;
  }
  engine.hooks.emit({ kind: "perkTriggered", seat, perk: Perk.GIANTS_HOUR.value });
  await engine.primitives.blitzAttack?.(permanentId, {
    decisionProvenance: { sourceCardId: cardId, sourcePermanentId: permanentId },
  });
}
