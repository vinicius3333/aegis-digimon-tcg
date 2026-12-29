import type { CareerLeague, CareerLeagueEntry } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { careerLeagueCalendar } from "@aegis/shared/career/careerLeagueCalendar";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { useState } from "react";
import { CareerStepper } from "@/career/CareerStepper";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerPackGrid } from "@/career/shop/CareerPackGrid";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  league: CareerLeague;
  entry: CareerLeagueEntry;
  victories: readonly string[];
  busy: boolean;
  onClaim: (order: CareerPackOrder) => void;
};

export function CareerLeagueClaim({ league, entry, victories, busy, onClaim }: Props) {
  const { t } = useTranslation();
  const products = [...getCareerOpenProducts({ victories })].reverse();
  const [selectedId, setSelectedId] = useState(products[0] ?? "");
  const [requested, setRequested] = useState(1);
  const maximum = Math.min(entry.packsLeft, careerEconomy.boosterMaximum);
  const amount = Math.min(requested, maximum);
  const isLastWeek = league.week === careerLeagueCalendar.weeks;

  return (
    <>
      <p className="career-desk__text" data-tone={isLastWeek ? "warning" : undefined}>
        {isLastWeek ? t("career.league.lastWeek") : t("career.league.pickSet")}
      </p>
      <CareerPackGrid
        productIds={products}
        owned={entry.collection.cards}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
      <div className="career-desk__actions">
        <CareerStepper
          label={t("career.shop.amount")}
          disabled={busy}
          value={amount}
          maximum={maximum}
          onChange={setRequested}
        />
        <CareerButton
          isMain
          disabled={busy || !selectedId}
          onClick={() => {
            onClaim({ productId: selectedId, amount });
            setRequested(1);
          }}
        >
          {t("career.league.take")} {amount} · {getCareerProductName(selectedId)}
        </CareerButton>
      </div>
    </>
  );
}
