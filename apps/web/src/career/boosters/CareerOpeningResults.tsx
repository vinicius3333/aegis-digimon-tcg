import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { useId, useMemo, useState } from "react";
import { careerCardRarities } from "@/career/boosters/careerCardRarities";
import type { CareerOpening } from "@/career/boosters/CareerOpening";
import { CareerPackSort } from "@/career/boosters/CareerPackSort";
import type { CareerPull } from "@/career/boosters/CareerPull";
import { CareerPullCard } from "@/career/boosters/CareerPullCard";
import { CareerPullTools } from "@/career/boosters/CareerPullTools";
import { getPullGridStyle } from "@/career/boosters/getPullGridStyle";
import { listCareerPulls } from "@/career/boosters/listCareerPulls";
import { listSealedPacks } from "@/career/boosters/listSealedPacks";
import { sortCareerPackCards } from "@/career/boosters/sortCareerPackCards";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { CareerCardWindow } from "@/career/cards/CareerCardWindow";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import { getPackCardKey } from "@/packOpening/getPackCardKey";
import "@/career/boosters/results.css";

const LANDING_CARDS = 24;
const ACCIDENTAL_PRESS_MS = 350;

const everyCard: CareerCardFilters = { query: "", show: CareerCardFilter.ALL.value, color: "", set: "" };

type Props = {
  opening: CareerOpening;
  owned: CareerCounts;
  sealed: CareerCounts;
  isBusy: boolean;
  onOpen: (packs: readonly CareerPackOrder[]) => void;
  onShop: () => void;
  onBack: () => void;
};

export function CareerOpeningResults({ opening, owned, sealed, isBusy, onOpen, onShop, onBack }: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const titleId = useId();
  const [shownAt] = useState(() => performance.now());
  const [openPull, setOpenPull] = useState<CareerPull>();
  const [order, setOrder] = useState<CareerPackSort>(CareerPackSort.RARITY.value);
  const [filters, setFilters] = useState(everyCard);
  const { lots, spareData = 0, sealedCount = 0 } = opening;
  const pulls = useMemo(() => listCareerPulls(opening), [opening]);
  const newPulls = pulls.filter(({ isNew }) => isNew);
  const counted = filterCareerCards({
    cards: filters.onlyNew ? newPulls : pulls,
    owned,
    filters: { ...filters, color: "", onlyNew: false },
    getCardName,
  });
  const matches = new Set(
    filters.color ? counted.filter(({ colors }) => colors.some((color) => color === filters.color)) : counted,
  );
  const shown = sortCareerPackCards({ cards: pulls.filter((pull) => matches.has(pull)), order, locale, getCardName });
  const landingCount = Math.min(shown.length, LANDING_CARDS);
  const sealedPacks = listSealedPacks(sealed);
  const next = sealedPacks.find(({ productId }) => productId === lots.at(-1)?.productId) ?? sealedPacks[0];
  const summary = [
    newPulls.length > 0 ? countNewCards(newPulls.length) : undefined,
    spareData > 0
      ? t("career.opening.spareData", { data: t("career.data", { count: spareData.toLocaleString(locale) }) })
      : undefined,
  ];

  function countNewCards(count: number): string {
    return count === 1 ? t("career.opening.newOne") : t("career.opening.newMany", { count });
  }

  function countPacks(count: number): string {
    return count === 1 ? t("packOpening.openOne") : t("packOpening.openMany", { count });
  }

  function press(action: () => void) {
    if (performance.now() - shownAt >= ACCIDENTAL_PRESS_MS) {
      action();
    }
  }

  function renderNext() {
    if (next) {
      const amount = Math.min(next.amount, careerEconomy.boosterMaximum);
      return (
        <CareerButton
          isMain
          icon="booster"
          packIds={[next.productId]}
          disabled={isBusy}
          label={`${countPacks(amount)}: ${getCareerProductName(next.productId)}`}
          onClick={() => press(() => onOpen([{ productId: next.productId, amount }]))}
        >
          {isBusy ? t("packOpening.opening") : countPacks(amount)}
        </CareerButton>
      );
    }
    return (
      <CareerButton isMain icon="shop" onClick={() => press(onShop)}>
        {t("career.opening.buyMore")}
      </CareerButton>
    );
  }

  return (
    <section className="career-results" aria-labelledby={titleId}>
      <header className="career-results__header">
        <h2 id={titleId}>{t("career.opening.obtained")}</h2>
        <p>{summary.filter(Boolean).join(" · ")}</p>
        {sealedCount > 0 ? <p role="alert">{t("career.opening.stillSealed", { count: sealedCount })}</p> : null}
        <CareerPullTools
          order={order}
          filters={filters}
          counted={counted}
          rarities={careerCardRarities.filter((value) => pulls.some(({ rarity }) => rarity === value))}
          shownCount={shown.length}
          onOrder={setOrder}
          onFilter={(patch) => setFilters((current) => ({ ...current, ...patch }))}
        />
      </header>
      <div className="career-results__stage">
        {shown.length === 0 ? (
          <p>{t("career.cards.empty")}</p>
        ) : (
          <ul className="career-results__cards" style={getPullGridStyle(shown.length)}>
            {shown.map((pull, index) => (
              <CareerPullCard
                key={`${getPackCardKey(pull)}:${pull.rarity}`}
                pull={pull}
                landing={Math.max(0, landingCount - 1 - index)}
                onOpen={() => setOpenPull(pull)}
              />
            ))}
          </ul>
        )}
      </div>
      <footer className="career-results__actions">
        <button
          type="button"
          className="career-button"
          data-pad="back"
          onClick={() => {
            playSound("nav");
            onBack();
          }}
        >
          {t("mobile.back")}
        </button>
        {renderNext()}
        <CareerNoticeSlot />
      </footer>
      {openPull ? (
        <CareerCardWindow
          cardId={openPull.cardId}
          artId={openPull.artId}
          copies={owned[openPull.cardId] ?? openPull.copies}
          rarity={openPull.rarity}
          onClose={() => setOpenPull(undefined)}
        />
      ) : null}
    </section>
  );
}
