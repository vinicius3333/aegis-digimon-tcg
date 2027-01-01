import type { SequencedServerEvent } from "@aegis/shared/protocol/events";
import { findPerk } from "@aegis/shared/roguelike/findPerk";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import type { Seat } from "@aegis/shared/schema/enums";
import type { HeldPerk } from "@/game/perks/HeldPerk";
import type { PerkMatch } from "@/game/perks/PerkMatch";
import { Side } from "@/game/side";

type Params = { match: PerkMatch; events: readonly SequencedServerEvent[]; viewerSeat: Seat };

export function listHeldPerks({ match, events, viewerSeat }: Params): HeldPerk[] {
  const lastTurnEnd = events.filter(({ kind }) => kind === "turnEnded").at(-1)?.seq ?? 0;
  const eventsThisTurn = events.filter(({ seq }) => seq > lastTurnEnd);

  function listActive(perks: readonly Perk[], side: Side): HeldPerk[] {
    const isOwner = (seat: Seat) => (seat === viewerSeat) === (side === Side.Viewer);
    const wasTakenThisTurn = (perk: Perk) =>
      eventsThisTurn.some((event) => event.kind === "perkTaken" && event.perk === perk && isOwner(event.seat));
    return [...new Set(perks)]
      .filter(
        (perk) =>
          findPerk(perk)!.kind !== PerkKind.COMEBACK.value || (perk === Perk.ALL_OUT.value && wasTakenThisTurn(perk)),
      )
      .map((perk) => ({ perk, side }));
  }

  return [
    ...listActive(match.viewer, Side.Viewer),
    ...(match.anomaly ? [{ perk: match.anomaly }] : []),
    ...listActive(match.rival, Side.Opponent),
  ];
}
