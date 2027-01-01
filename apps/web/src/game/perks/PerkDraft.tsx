import type { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkDraftReason } from "@aegis/shared/roguelike/PerkDraftReason";
import { useEffect, useId, useLayoutEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "@/design/primitives";
import { playSound } from "@/design/sound";
import { boardView } from "@/game/overlay/choice/boardView";
import { PerkPicker } from "@/game/perks/PerkPicker";
import { usePerkCountdown } from "@/game/perks/usePerkCountdown";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/shell/hud.css";
import "@/game/perks/perks.css";

const HURRY_SECONDS = 5;

const words: Record<PerkDraftReason, { title: TranslationKey; detail: TranslationKey }> = {
  [PerkDraftReason.OPENING.value]: { title: "perk.draft.opening", detail: "perk.draft.openingDetail" },
  [PerkDraftReason.COMEBACK.value]: { title: "perk.draft.comeback", detail: "perk.draft.comebackDetail" },
  [PerkDraftReason.LEVEL.value]: { title: "perk.draft.level", detail: "perk.draft.levelDetail" },
};

type Props = {
  reason: PerkDraftReason;
  perks: readonly Perk[];
  secondsToChoose?: number;
  onChoose: (optionIndex: number) => void;
};

export function PerkDraft({ reason, perks, secondsToChoose, onChoose }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const [isChosen, setIsChosen] = useState(false);
  const [isViewingBoard, setIsViewingBoard] = useState(false);
  const secondsLeft = usePerkCountdown({ seconds: secondsToChoose, isStopped: isChosen });
  const isHurrying = (secondsLeft !== undefined && secondsLeft <= HURRY_SECONDS) || undefined;
  const stage = document.getElementById("aegis-stage") ?? document.body;
  const { title, detail } = words[reason];

  useEffect(() => playSound("prompt"), []);
  useLayoutEffect(() => (isViewingBoard ? boardView.open() : undefined), [isViewingBoard]);

  if (isViewingBoard) {
    return createPortal(
      <button
        type="button"
        autoFocus
        className="perk-draft-return"
        data-hurry={isHurrying}
        onClick={() => setIsViewingBoard(false)}
      >
        {t("perk.draft.return")}
        {secondsLeft === undefined ? null : <b aria-hidden="true">{secondsLeft}</b>}
      </button>,
      stage,
    );
  }

  return (
    <Dialog className="perk-draft" labelledBy={titleId} closeOnBackdrop={false} closeOnEscape={false}>
      <header className="perk-draft__header" data-reason={reason}>
        <h2 id={titleId}>{t(title)}</h2>
        <p>{t(detail)}</p>
      </header>
      <PerkPicker
        perks={perks}
        isBusy={isChosen}
        onChoose={(perk) => {
          setIsChosen(true);
          onChoose(perks.indexOf(perk));
        }}
      />
      <footer className="perk-draft__footer">
        {secondsToChoose === undefined ? null : (
          <span
            className="perk-draft__timer"
            data-hurry={isHurrying}
            style={{ "--perk-seconds": secondsToChoose, "--perk-left": secondsLeft } as CSSProperties}
          >
            <i aria-hidden="true" />
            <b aria-hidden="true">{secondsLeft}</b>
            <span className="aegis-sr-only">{t("perk.draft.time", { count: secondsToChoose })}</span>
          </span>
        )}
        <button type="button" className="perk-draft__board" onClick={() => setIsViewingBoard(true)}>
          {t("overlay.viewBoard")}
        </button>
      </footer>
    </Dialog>
  );
}
