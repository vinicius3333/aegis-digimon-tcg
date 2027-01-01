import type { CareerCounts, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { useMemo, useState } from "react";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterButton } from "@/career/cards/CareerCardFilterButton";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { CareerCardWindow } from "@/career/cards/CareerCardWindow";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import { CareerDismantleBatch } from "@/career/lab/CareerDismantleBatch";
import { CareerDismantleRow } from "@/career/lab/CareerDismantleRow";
import { listCareerDismantleCards, type CareerDismantleCard } from "@/career/lab/listCareerDismantleCards";
import { listCareerHeaps } from "@/career/lab/listCareerHeaps";
import { useCareerCrafting } from "@/career/lab/useCareerCrafting";
import { prepareFlight } from "@/career/result/prepareFlight";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { CareerSearchField } from "@/career/shell/CareerSearchField";
import { HudIcon } from "@/career/shell/HudIcon";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/lab/dismantle.css";

const pageSize = 36;

type SelectionParams = { printingId: string; amount: number };
type RowParams = { entry: CareerDismantleCard; review: boolean };

type Props = {
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: (message: string) => void;
};

export function CareerDismantle({ profile, busy, run, onNotice }: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const crafting = useCareerCrafting({ run, onNotice });
  const [selected, setSelected] = useState<CareerCounts>({});
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [detail, setDetail] = useState<CareerDismantleCard>();
  const [onlyAlternate, setOnlyAlternate] = useState(false);
  const [limit, setLimit] = useState(pageSize);
  const [filters, setFilters] = useState<CareerCardFilters>({
    query: "",
    color: "",
    set: "",
    show: CareerCardFilter.ALL.value,
  });
  const { collection } = profile;
  const entries = useMemo(() => listCareerDismantleCards(collection), [collection]);
  const picked = entries.filter(({ printingId }) => selected[printingId]);
  const totals: CareerCounts = {};
  let count = 0;
  let gained = 0;
  for (const { card, printingId, value } of picked) {
    const amount = selected[printingId]!;
    totals[card.cardId] = (totals[card.cardId] ?? 0) + amount;
    count += amount;
    gained += amount * value;
  }
  const value = gained.toLocaleString(locale);
  const multiple = careerEconomy.alternateArtMultiplier;
  const printingQuery = filters.query.trim().toUpperCase();
  const byPrinting = printingQuery.includes("_");
  const candidates = entries.filter(
    ({ card, printingId }) =>
      (!onlyAlternate || card.cardId !== printingId) && (!byPrinting || printingId.includes(printingQuery)),
  );
  const cards = candidates.map(({ card }) => card);
  const counted = filterCareerCards({
    cards,
    filters: { ...filters, color: "", query: byPrinting ? "" : filters.query },
    getCardName,
    owned: collection.cards,
  });
  const matches = new Set(
    counted.filter((card) => !filters.color || card.colors.some((color) => color === filters.color)),
  );
  const shown = candidates.filter(({ card }) => matches.has(card));

  function changeFilters(patch: Partial<CareerCardFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setLimit(pageSize);
  }

  function updateSelection({ printingId, amount }: SelectionParams) {
    const next = { ...selected };
    if (amount > 0) {
      next[printingId] = amount;
    } else {
      delete next[printingId];
    }
    setSelected(next);
    if (Object.keys(next).length === 0) {
      setIsReviewing(false);
    }
  }

  function addBatch(batch: CareerCounts) {
    const next = { ...selected };
    for (const [id, amount] of Object.entries(batch)) {
      next[id] = (next[id] ?? 0) + amount;
    }
    setSelected(next);
    setIsBatchOpen(false);
    setIsReviewing(true);
  }

  async function dismantle() {
    const fly = prepareFlight({
      from: '.career-recycle__actions [src$="data.webp"]',
      to: '.career-wallet [src$="data.webp"]',
      amount: count,
    });
    const isDone = await crafting.dismantle({ cards: selected, collection });
    setIsReviewing(false);
    setSelected({});
    if (isDone) {
      fly();
    }
  }

  function renderRow({ entry, review }: RowParams) {
    return (
      <CareerDismantleRow
        key={entry.printingId}
        entry={entry}
        amount={selected[entry.printingId] ?? 0}
        selectedCopies={totals[entry.card.cardId] ?? 0}
        busy={busy}
        onChange={(amount) => updateSelection({ printingId: entry.printingId, amount })}
        onOpen={review ? undefined : () => setDetail(entry)}
      />
    );
  }

  return (
    <div className="career-recycle">
      <div className="career-recycle__tools">
        <button
          type="button"
          className="career-chip-button"
          aria-haspopup="dialog"
          disabled={busy}
          onClick={() => setIsBatchOpen(true)}
        >
          <HudIcon name="decks" size={22} /> {t("career.lab.batch")}
        </button>
        <button
          type="button"
          className="career-chip-button"
          aria-pressed={onlyAlternate}
          aria-label={t("packOpening.alternateArt")}
          onClick={() => {
            setOnlyAlternate(!onlyAlternate);
            setLimit(pageSize);
          }}
        >
          AA ×{multiple}
        </button>
        <CareerSearchField value={filters.query} onChange={(query) => changeFilters({ query })}>
          <CareerCardFilterButton
            filters={filters}
            onlyOwned
            sets={[]}
            rarities={[...new Set(entries.flatMap(({ card }) => (card.rarity ? [card.rarity] : [])))]}
            counted={counted}
            shownCount={shown.length}
            onChange={changeFilters}
          />
        </CareerSearchField>
      </div>
      <p className="career-recycle__hint">
        {t("career.lab.hint", { percent: careerEconomy.dismantleShare * 100, multiple })}
      </p>
      <div className="career-recycle__scroll" key={JSON.stringify([filters, onlyAlternate])}>
        {shown.length === 0 ? <p className="career-desk__text">{t("career.cards.empty")}</p> : null}
        <ul data-pad="start">{shown.slice(0, limit).map((entry) => renderRow({ entry, review: false }))}</ul>
        {shown.length > limit ? (
          <CareerButton onClick={() => setLimit(limit + pageSize)}>{t("ranked.deck.showMore")}</CareerButton>
        ) : null}
      </div>
      <div className="career-recycle__actions">
        {count > 0 ? (
          <button
            className="career-icon-button"
            type="button"
            aria-label={t("mobile.clear")}
            disabled={busy}
            onClick={() => setSelected({})}
          >
            <HudIcon name="close" size={18} />
          </button>
        ) : null}
        <CareerButton
          isMain
          hasPopup
          disabled={busy || !count}
          onClick={() => setIsReviewing(true)}
          value={
            count ? (
              <>
                <HudIcon name="data" />+{value}
              </>
            ) : undefined
          }
        >
          {count ? t("career.lab.review", { count: count.toLocaleString(locale) }) : t("career.lab.pick")}
        </CareerButton>
      </div>
      {isBatchOpen ? (
        <CareerDismantleBatch
          heaps={listCareerHeaps({
            owned: collection.cards,
            alternateArts: collection.alternateArts,
            decks: collection.decks,
            selected,
          })}
          onAdd={addBatch}
          onClose={() => setIsBatchOpen(false)}
        />
      ) : null}
      {isReviewing ? (
        <CareerDialog
          title={t("career.lab.confirmTitle")}
          className="career-recycle-review"
          onClose={() => setIsReviewing(false)}
        >
          <p>{t("career.lab.confirmBody", { value })}</p>
          <ul className="career-dialog__scroll">{picked.map((entry) => renderRow({ entry, review: true }))}</ul>
          <div className="career-recycle__actions">
            <CareerButton onClick={() => setIsReviewing(false)} disabled={busy}>
              {t("common.cancel")}
            </CareerButton>
            <CareerButton disabled={busy || count === 0} onClick={() => void dismantle()}>
              {t("career.lab.confirm")} ({count.toLocaleString(locale)})
            </CareerButton>
          </div>
        </CareerDialog>
      ) : null}
      {detail ? (
        <CareerCardWindow
          cardId={detail.card.cardId}
          artId={detail.printingId}
          copies={detail.owned}
          onClose={() => setDetail(undefined)}
        />
      ) : null}
    </div>
  );
}
