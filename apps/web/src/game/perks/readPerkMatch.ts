import type { Seat } from "@aegis/shared/schema/enums";
import type { GameState } from "@aegis/shared/schema/GameState";
import type { PerkMatch } from "@/game/perks/PerkMatch";

type Params = { state: GameState | undefined; viewerSeat: Seat };

export function readPerkMatch({ state, viewerSeat }: Params): PerkMatch | undefined {
  if (!state?.perks) {
    return undefined;
  }
  const { active, stake, anomaly } = state.perks;
  const held = [...active];
  return {
    viewer: held.filter(({ seat }) => seat === viewerSeat).map(({ perk }) => perk),
    rival: held.filter(({ seat }) => seat !== viewerSeat).map(({ perk }) => perk),
    stake,
    anomaly: anomaly || undefined,
  };
}
