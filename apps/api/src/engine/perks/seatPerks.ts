import { ArraySchema } from "@colyseus/schema";
import { ActivePerk } from "@aegis/shared/schema/ActivePerk";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkMatchState } from "@aegis/shared/schema/PerkMatchState";
import type { GameState } from "@aegis/shared/schema/GameState";
import type { Seat } from "@aegis/shared/schema/enums";

type Params = { state: GameState; seat: Seat; perks: readonly Perk[] };

export function seatPerks({ state, seat, perks }: Params): void {
  state.perks ??= new PerkMatchState();
  state.perks.active = new ArraySchema(
    ...state.perks.active.filter((active) => active.seat !== seat),
    ...perks.map((perk) => new ActivePerk().assign({ perk, seat })),
  );
}
