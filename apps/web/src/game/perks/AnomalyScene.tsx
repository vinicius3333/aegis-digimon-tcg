import { findPerk } from "@aegis/shared/roguelike/findPerk";
import type { Seat } from "@aegis/shared/schema/enums";
import { useEffect } from "react";
import { HudIcon } from "@/career/shell/HudIcon";
import { CardBack } from "@/design/cards";
import { playSound } from "@/design/sound";
import { CardArt } from "@/game/overlay/CardArt";
import type { PerkCue } from "@/game/perks/PerkCue";
import { RouletteWheel } from "@/game/perks/RouletteWheel";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/shell/hud.css";
import "@/game/perks/perks.css";
import "@/game/perks/anomalyScene.css";

const CARD_WIDTH = 168;
const ICON_SIZE = 176;

type Props = { event: Extract<PerkCue["event"], { kind: "perkTriggered" }>; viewerSeat: Seat };

export function AnomalyScene({ event, viewerSeat }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const { card, bonus, perk, seat } = event;
  const { name } = usePerkWords()(perk);
  const result = bonus ? t(`perk.roulette.${bonus}`, findPerk(perk)!.numbers) : card && getCardName(card.cardId);

  useEffect(() => playSound(bonus ? "shuffle" : "reveal"), [bonus]);

  return (
    <div className="perk-flash anomaly-scene" role="status">
      {card ? (
        <span
          className="anomaly-scene__card"
          data-side={seat === viewerSeat ? "viewer" : "rival"}
          data-to={card.to}
          aria-hidden="true"
        >
          <CardBack width={CARD_WIDTH} useSelectedSleeve={seat === viewerSeat} />
          <CardArt cardId={card.cardId} artId={card.artId} width={CARD_WIDTH} />
        </span>
      ) : null}
      {bonus ? <RouletteWheel bonus={bonus} /> : null}
      {card || bonus ? null : <HudIcon name={`perk-${perk}`} size={ICON_SIZE} />}
      <p>
        {name}
        {result ? <strong>{result}</strong> : null}
      </p>
    </div>
  );
}
