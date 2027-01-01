import type { Seat } from "@aegis/shared/schema/enums";
import { useEffect } from "react";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import type { PerkCue } from "@/game/perks/PerkCue";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/shell/hud.css";
import "@/game/perks/perks.css";

const ICON_SIZE = 176;

type Props = {
  event: Extract<PerkCue["event"], { kind: "perkTaken" }>;
  viewerSeat: Seat;
  opponentName: string;
};

export function PerkFlash({ event, viewerSeat, opponentName }: Props) {
  const { t } = useTranslation();
  const { name } = usePerkWords()(event.perk);
  const isViewer = event.seat === viewerSeat;

  useEffect(() => playSound("buff"), []);

  return (
    <div className="perk-flash" data-side={isViewer ? "viewer" : "rival"} role="status">
      <HudIcon name={`perk-${event.perk}`} size={ICON_SIZE} />
      <p>
        {t(isViewer ? "perk.flash.viewer" : "perk.flash.rival", { name: opponentName })} <strong>{name}</strong>
      </p>
    </div>
  );
}
