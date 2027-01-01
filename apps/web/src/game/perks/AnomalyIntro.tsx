import type { Perk } from "@aegis/shared/roguelike/Perk";
import { useEffect, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { playSound } from "@/design/sound";
import { useIntroSkip } from "@/game/career/useIntroSkip";
import { PerkFace } from "@/game/perks/PerkFace";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { MATCH_INTRO_LEAVE_MS } from "@/game/screen/hooks/useMatchIntro";
import { useTranslation } from "@/i18n/useTranslation";
import "@/game/perks/anomalyIntro.css";

type Props = { anomaly: Perk; viewerName: string; rivalName: string; leaving: boolean; onSkip: () => void };

export function AnomalyIntro({ anomaly, viewerName, rivalName, leaving, onSkip }: Props) {
  const { t } = useTranslation();
  const { name, text } = usePerkWords()(anomaly);
  const label = t("perk.anomaly.label");
  useIntroSkip(onSkip);
  useEffect(() => playSound("prompt"), []);

  return createPortal(
    <div
      className="anomaly-intro"
      data-leaving={leaving || undefined}
      data-testid="anomaly-intro"
      style={{ "--intro-leave": `${MATCH_INTRO_LEAVE_MS}ms` } as CSSProperties}
      onClick={onSkip}
    >
      <p className="aegis-sr-only" role="status">{`${label}. ${name}. ${text}`}</p>
      <strong className="anomaly-intro__title" aria-hidden="true">
        {label}
      </strong>
      <span className="anomaly-intro__player" data-side="viewer" aria-hidden="true">
        <b>{viewerName}</b>
      </span>
      <span className="perk-card" aria-hidden="true">
        <PerkFace perk={anomaly} />
      </span>
      <span className="anomaly-intro__player" data-side="rival" aria-hidden="true">
        <b>{rivalName}</b>
      </span>
      <button type="button" className="anomaly-intro__skip" onClick={onSkip}>
        {t("matchIntro.skip")}
      </button>
    </div>,
    document.body,
  );
}
