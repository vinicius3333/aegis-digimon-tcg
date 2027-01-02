import { ArraySchema } from "@colyseus/schema";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import type { GameState } from "@aegis/shared/schema/GameState";
import { PerkMatchState } from "@aegis/shared/schema/PerkMatchState";
import { seatPerks } from "#api/engine/perks/seatPerks";
import type { ScenarioFixture } from "#api/engine/scenario/types";

type Params = { state: GameState } & Pick<ScenarioFixture, "anomaly" | "perkSeat" | "rivalPerk">;

const seats = [0, 1] as const;

export function layFixturePerks({ state, anomaly, perkSeat, rivalPerk }: Params): void {
  if (!anomaly && !rivalPerk && perkSeat === undefined) {
    return;
  }
  const spentDrafts = roguelikeRules.comebackSecurity.length;
  const comebackDrafts = seats.map((seat) => (seat === perkSeat ? 0 : spentDrafts));
  state.perks = new PerkMatchState().assign({
    anomaly: anomaly ?? "",
    comebackDrafts: new ArraySchema<number>(...comebackDrafts),
  });
  seatPerks({ state, seat: 1, perks: rivalPerk ? [rivalPerk] : [] });
}
