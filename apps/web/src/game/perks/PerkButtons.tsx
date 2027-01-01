import type { SequencedServerEvent } from "@aegis/shared/protocol/events";
import type { Seat } from "@aegis/shared/schema/enums";
import { HudIcon } from "@/career/shell/HudIcon";
import type { HeldPerk } from "@/game/perks/HeldPerk";
import { usePerkOwnerLabel } from "@/game/perks/usePerkOwnerLabel";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useWaveCountdown } from "@/game/perks/useWaveCountdown";
import { Side } from "@/game/side";
import "@/game/perks/perkButtons.css";

type Props = {
  held: readonly HeldPerk[];
  side?: Side;
  events: readonly SequencedServerEvent[];
  viewerSeat: Seat;
  opponentName: string;
  turnCount: number;
  onOpen: (held: HeldPerk) => void;
};

export function PerkButtons({ held, side, events, viewerSeat, opponentName, turnCount, onOpen }: Props) {
  const getPerkWords = usePerkWords();
  const getOwnerLabel = usePerkOwnerLabel(opponentName);
  const getWaveCountdown = useWaveCountdown(turnCount);
  const acted = events.filter((event) => event.kind === "perkTriggered").at(-1);
  const actedSide = acted?.seat === viewerSeat ? Side.Viewer : Side.Opponent;
  const shown = held.filter((entry) => entry.side === side);

  if (shown.length === 0) {
    return null;
  }

  return (
    <div className="perk-buttons" data-side={side ?? "both"}>
      {shown.map((entry) => {
        const hasActed = acted?.perk === entry.perk && (side === undefined || side === actedSide);
        const wave = getWaveCountdown(entry.perk);
        const label = `${getOwnerLabel(side)}: ${getPerkWords(entry.perk).name}`;
        return (
          <button
            key={entry.perk}
            type="button"
            aria-label={wave ? `${label}. ${wave.label}` : label}
            aria-haspopup="dialog"
            onClick={() => onOpen(entry)}
          >
            <span
              key={hasActed ? acted.seq : 0}
              data-acted={hasActed || undefined}
              data-now={wave?.turns === 0 || undefined}
            >
              <HudIcon name={`perk-${entry.perk}`} size={36} />
              {wave ? <b aria-hidden="true">{wave.turns || "!"}</b> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
