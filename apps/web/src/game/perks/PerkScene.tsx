import type { Seat } from "@aegis/shared/schema/enums";
import { AnomalyScene } from "@/game/perks/AnomalyScene";
import type { PerkCue } from "@/game/perks/PerkCue";
import { PerkFlash } from "@/game/perks/PerkFlash";

type Props = { event: PerkCue["event"]; viewerSeat: Seat; opponentName: string };

export function PerkScene({ event, viewerSeat, opponentName }: Props) {
  if (event.kind === "perkTaken") {
    return <PerkFlash event={event} viewerSeat={viewerSeat} opponentName={opponentName} />;
  }
  return <AnomalyScene event={event} viewerSeat={viewerSeat} />;
}
