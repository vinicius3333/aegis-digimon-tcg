import { Perk } from "@aegis/shared/roguelike/Perk";
import { RouletteBonus } from "@aegis/shared/roguelike/RouletteBonus";
import { closeEventBatch } from "#api/engine/perks/closeEventBatch";
import type { PerkContext } from "#api/engine/perks/PerkContext";

const { cards, memory, security } = Perk.ROULETTE.numbers;
const KEPT_CARDS = 10;
const deckCost: Record<RouletteBonus, number> = { cards, memory: 0, security };

export async function spinRoulette({ engine, seat }: PerkContext): Promise<void> {
  const spare = Math.max(0, engine.state.players[seat]!.deck.length - KEPT_CARDS);
  const bonuses = Object.values(RouletteBonus)
    .map(({ value }) => value)
    .filter((bonus) => deckCost[bonus] <= spare);
  const roll = engine.rngForSeat?.(seat)() ?? 0;
  const bonus = bonuses[Math.floor(roll * bonuses.length)]!;
  engine.hooks.emit({ kind: "perkTriggered", seat, perk: Perk.ROULETTE.value, bonus });
  await closeEventBatch();
  if (bonus === RouletteBonus.CARDS.value) {
    await engine.primitives.draw(seat, cards);
  }
  if (bonus === RouletteBonus.MEMORY.value) {
    engine.memory.addMemoryForSeat(seat, memory, "perk");
  }
  if (bonus === RouletteBonus.SECURITY.value) {
    await engine.primitives.recoverToSecurity(seat, security);
  }
}
