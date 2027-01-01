import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findPerk } from "@aegis/shared/roguelike/findPerk";
import { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import type { Seat } from "@aegis/shared/schema/enums";
import type { GameState } from "@aegis/shared/schema/GameState";
import { useId } from "react";
import { Dialog } from "@/design/primitives";
import { MatchTimer, viewerDecisionTimed } from "@/game/MatchTimer";
import type { HeldPerk } from "@/game/perks/HeldPerk";
import { PerkFace } from "@/game/perks/PerkFace";
import { usePerkOwnerLabel } from "@/game/perks/usePerkOwnerLabel";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useWaveCountdown } from "@/game/perks/useWaveCountdown";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";
import "@/game/perks/perkDetails.css";

const kindLabels: Partial<Record<PerkKind, TranslationKey>> = {
  [PerkKind.MAIN.value]: "perk.kind.main",
  [PerkKind.COMEBACK.value]: "perk.kind.comeback",
  [PerkKind.LEGENDARY.value]: "perk.kind.legendary",
};

type Props = {
  held: readonly HeldPerk[];
  open: HeldPerk;
  stake: MatchStake;
  state: GameState;
  viewerSeat: Seat;
  turnCount: number;
  opponentName: string;
  onOpen: (held: HeldPerk) => void;
  onClose: () => void;
};

export function PerkDetails({ held, open, stake, state, viewerSeat, turnCount, opponentName, onOpen, onClose }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const { name } = usePerkWords()(open.perk);
  const wave = useWaveCountdown(turnCount)(open.perk);
  const ownerLabel = usePerkOwnerLabel(opponentName)(open.side);
  const { kind } = findPerk(open.perk)!;
  const kindLabel = kindLabels[kind];
  const position = held.findIndex(({ perk, side }) => perk === open.perk && side === open.side);

  function move(step: number) {
    onOpen(held.at((position + step) % held.length)!);
  }

  return (
    <Dialog className="perk-details" labelledBy={titleId} onClose={onClose}>
      {state.matchTimer && !viewerDecisionTimed(state, viewerSeat) ? (
        <div className="game-decision-clocks">
          <MatchTimer state={state} seat={viewerSeat === 0 ? 1 : 0} opponent />
          <MatchTimer state={state} seat={viewerSeat} />
        </div>
      ) : null}
      <header>
        <h2 id={titleId}>
          {ownerLabel}
          <span className="aegis-sr-only">: {name}</span>
        </h2>
        <p>
          {kindLabel ? <strong>{t(kindLabel)}</strong> : null}
          <span>{t(kind === PerkKind.COMEBACK.value ? "perk.lasts.once" : "perk.lasts.match")}</span>
          {wave ? <strong>{wave.label}</strong> : null}
        </p>
      </header>
      <div className="perk-details__body" key={`${open.side}-${open.perk}`}>
        <div className="perk-details__card">
          <PerkFace perk={open.perk} />
        </div>
      </div>
      {stake === MatchStake.NONE.value ? (
        <p className="perk-details__note">{t("roguelike.stake.none", { count: careerEconomy.paidMatchesPerPair })}</p>
      ) : null}
      <footer>
        {held.length > 1 ? (
          <>
            <button type="button" onClick={() => move(-1)}>
              {t("career.guide.previous")}
            </button>
            <span aria-hidden="true">
              {position + 1}/{held.length}
            </span>
            <button type="button" onClick={() => move(1)}>
              {t("career.guide.next")}
            </button>
          </>
        ) : null}
        <button type="button" data-arena-cancel onClick={onClose}>
          {t("common.close")}
        </button>
      </footer>
    </Dialog>
  );
}
