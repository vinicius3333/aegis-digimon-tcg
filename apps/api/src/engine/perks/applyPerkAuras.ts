import type { GameEngine } from "#api/engine/GameEngine";
import { listPerksInPlay } from "#api/engine/perks/listPerksInPlay";
import { perkEffects } from "#api/engine/perks/perkEffects";

export function applyPerkAuras(engine: GameEngine): void {
  for (const { perk, seat } of listPerksInPlay(engine.state)) {
    perkEffects[perk].applyAura?.({ engine, seat });
  }
}
