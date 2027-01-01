import { ArraySchema } from "@colyseus/schema";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import type { GameState } from "@aegis/shared/schema/GameState";
import { PerkMatchState } from "@aegis/shared/schema/PerkMatchState";

type Params = { state: GameState; anomaly: Perk };

export function setAnomaly({ state, anomaly }: Params): void {
  const spentComebacks = roguelikeRules.comebackSecurity.length;
  state.perks = new PerkMatchState().assign({
    anomaly,
    comebackDrafts: new ArraySchema<number>(spentComebacks, spentComebacks),
  });
}
