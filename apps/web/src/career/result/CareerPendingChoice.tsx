import type { CareerCardChoice } from "@aegis/shared/career/CareerContracts";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { useState } from "react";
import { CareerCardPicker } from "@/career/result/CareerCardPicker";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/result/result.css";

type Props = { choice: CareerCardChoice; busy: boolean; onChoose: (cardId: string) => void };

export function CareerPendingChoice({ choice, busy, onChoose }: Props) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const name = findCareerFoe(choice.foeId)?.foe.name ?? "";
  return (
    <>
      <button
        type="button"
        className="career-window career-gift"
        aria-haspopup="dialog"
        aria-label={`${t("career.choice.open")}. ${t("career.choice.pending", { name })}`}
        onClick={() => {
          playSound("nav");
          setIsOpen(true);
        }}
      >
        <HudIcon name="gift" />
        <span className="career-gift__title">{t("career.choice.open")}</span>
      </button>
      {isOpen ? (
        <CareerDialog
          className="career-choice-dialog"
          title={t("career.choice.title")}
          onClose={() => setIsOpen(false)}
        >
          <CareerCardPicker choice={choice} busy={busy} onChoose={onChoose} />
        </CareerDialog>
      ) : null}
    </>
  );
}
