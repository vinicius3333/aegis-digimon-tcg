import { getCardDefinition } from "@aegis/shared/cards/registry";
import { useState } from "react";
import { CareerStepper } from "@/career/CareerStepper";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/lab/createButton.css";

type Props = {
  cardId: string;
  owned: number;
  copyLimit?: number;
  cost: number;
  data: number;
  isMain?: boolean;
  busy: boolean;
  onCreate: (amount: number) => void;
};

export function CareerCreateButton({ cardId, owned, copyLimit, cost, data, isMain, busy, onCreate }: Props) {
  const { t, locale } = useTranslation();
  const [requested, setRequested] = useState(1);
  const printedLimit = getCardDefinition(cardId)?.maxCountInDeck ?? 0;
  const remaining = Math.min(printedLimit, copyLimit ?? printedLimit) - owned;
  const maximum = Math.min(remaining, Math.floor(data / cost));
  const amount = Math.max(1, Math.min(requested, maximum));
  const price = (amount * cost).toLocaleString(locale);

  if (maximum < 1) {
    return (
      <CareerButton isMain={isMain} disabled onClick={() => undefined}>
        {remaining <= 0
          ? t("career.card.maxCopies")
          : t("career.card.createShort", { count: (cost - data).toLocaleString(locale) })}
      </CareerButton>
    );
  }

  return (
    <div className="career-desk__actions career-create-actions">
      <CareerStepper
        label={t("career.card.copies")}
        value={amount}
        maximum={maximum}
        onChange={setRequested}
        disabled={busy}
      />
      <CareerButton
        isMain={isMain}
        disabled={busy}
        label={t("career.card.create", { price })}
        value={
          <>
            <HudIcon name="data" />
            {price}
          </>
        }
        onClick={() => {
          onCreate(amount);
          setRequested(1);
        }}
      >
        {t("lobby.create")}
      </CareerButton>
    </div>
  );
}
