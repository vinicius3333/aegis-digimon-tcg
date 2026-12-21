import type { UsedDeck } from "@aegis/shared/decks/UsedDeck";
import type { ServerEvent } from "@aegis/shared/protocol/events";
import type { Seat } from "@aegis/shared/schema/enums";
import type { GameEngine } from "#api/engine/GameEngine";

type Params = {
  engine: GameEngine;
  event: Extract<ServerEvent, { kind: "gameOver" }>;
  seat: Seat;
  deck: UsedDeck | undefined;
};

export function getWinningAttackCardId({ engine, event, seat, deck }: Params): string | undefined {
  if (
    !deck?.deckId ||
    event.reason !== "security" ||
    event.result.outcome !== "win" ||
    event.result.winnerSeat !== seat
  ) {
    return undefined;
  }
  const attackerId = engine.combat.currentAttackerId;
  if (!attackerId) {
    return undefined;
  }
  const attacker = engine.access.permanentById(attackerId);
  if (attacker?.controllerSeat !== seat || attacker.topCard?.ownerSeat !== seat) {
    return undefined;
  }
  const cardId = attacker.topCard.cardId;
  return deck.mainDeck.includes(cardId) ? cardId : undefined;
}
