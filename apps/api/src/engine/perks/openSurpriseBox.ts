import { Perk } from "@aegis/shared/roguelike/Perk";
import { CardKind, Zone } from "@aegis/shared/schema/enums";
import { definitionOf } from "#api/engine/cards/cardData";
import type { PerkContext } from "#api/engine/perks/PerkContext";

const MIN_DECK = 2;

export async function openSurpriseBox({ engine, seat }: PerkContext): Promise<void> {
  const { deck } = engine.state.players[seat]!;
  const card = deck[0];
  if (!card || deck.length < MIN_DECK) {
    return;
  }
  const { kinds, level } = definitionOf(card);
  const isFree =
    kinds.includes(CardKind.Digimon) &&
    (level ?? Infinity) <= Perk.SURPRISE_BOX.numbers.level &&
    engine.primitives.isPlayProhibited?.(seat, card.cardId, "play", Zone.Deck) !== true;
  card.faceUp = true;
  engine.hooks.emit({
    kind: "perkTriggered",
    seat,
    perk: Perk.SURPRISE_BOX.value,
    card: {
      cardId: card.cardId,
      ...(card.artId ? { artId: card.artId } : {}),
      to: isFree ? "field" : "hand",
    },
  });
  if (isFree) {
    await engine.primitives.playInstances([card.instanceId], { payCost: false });
    return;
  }
  await engine.primitives.returnToHand([card.instanceId], { byEffectSeat: seat });
}
