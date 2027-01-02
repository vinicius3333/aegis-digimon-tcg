import { useDeferredValue, useMemo, useState } from "react";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { useTranslation } from "@/i18n/useTranslation";
import { BoosterOddsKind } from "@/packOpening/boosterTab/BoosterOddsKind";
import { getPackCardKey } from "@/packOpening/getPackCardKey";
import { PackResultCard } from "@/packOpening/PackResultCard";
import { groupPackResults } from "@/packOpening/results/groupPackResults";
import { ResultGrouping } from "@/packOpening/results/ResultGrouping";
import { ResultRarityFilter } from "@/packOpening/results/ResultRarityFilter";
import { ResultSort } from "@/packOpening/results/ResultSort";

type Props = {
  cards: readonly PackCard[];
  packSize?: number;
  foilEnabled: boolean;
  onInspect: (index: number) => void;
};

const RARITY_OPTIONS = [
  ResultRarityFilter.ALL,
  ResultRarityFilter.ALTERNATE_ART,
  BoosterOddsKind.SECRET_RARE,
  BoosterOddsKind.ULTRA_RARE,
  BoosterOddsKind.SUPER_RARE,
  BoosterOddsKind.RARE,
  BoosterOddsKind.UNCOMMON,
  BoosterOddsKind.COMMON,
];

export function PackOpeningResults({ cards, foilEnabled, onInspect, packSize }: Props) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [rarity, setRarity] = useState<string>(ResultRarityFilter.ALL.value);
  const [sort, setSort] = useState<ResultSort>(ResultSort.PACK_ORDER.value);
  const [grouping, setGrouping] = useState<ResultGrouping>(ResultGrouping.PACK.value);
  const deferredQuery = useDeferredValue(query);
  const groups = useMemo(
    () => groupPackResults({ cards, query: deferredQuery, rarity, sort, grouping, packSize, t }),
    [cards, deferredQuery, rarity, sort, grouping, packSize, t],
  );
  const shown = groups.reduce((total, group) => total + group.entries.length, 0);
  const filtered = query.trim().length > 0 || rarity !== ResultRarityFilter.ALL.value;

  function clearFilters() {
    setQuery("");
    setRarity(ResultRarityFilter.ALL.value);
  }

  return (
    <section className="pack-opening-results" aria-label={t("packOpening.resultsLabel")}>
      <div className="pack-opening-results__heading">
        <h2>{t("packOpening.results", { count: cards.length })}</h2>
        <p>{t("packOpening.resultsHint")}</p>
      </div>
      <div className="pack-opening-results__toolbar" role="search">
        <label className="pack-opening-results__search">
          <span className="pack-opening-results__label">{t("packOpening.search")}</span>
          <input
            type="search"
            value={query}
            placeholder={t("packOpening.searchHint")}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="pack-opening-results__control">
          <span className="pack-opening-results__label">{t("packOpening.rarity")}</span>
          <select value={rarity} onChange={(event) => setRarity(event.target.value)}>
            {RARITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="pack-opening-results__control">
          <span className="pack-opening-results__label">{t("packOpening.sort")}</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as ResultSort)}>
            {Object.values(ResultSort).map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="pack-opening-results__control">
          <span className="pack-opening-results__label">{t("packOpening.group")}</span>
          <select value={grouping} onChange={(event) => setGrouping(event.target.value as ResultGrouping)}>
            {Object.values(ResultGrouping).map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="pack-opening-results__summary" aria-live="polite">
        {filtered
          ? t("packOpening.showing", { shown, total: cards.length })
          : t("common.cards", { count: cards.length })}
        {filtered ? (
          <button type="button" onClick={clearFilters}>
            {t("packOpening.clearFilters")}
          </button>
        ) : null}
      </p>
      {groups.length === 0 ? <p className="pack-opening-results__empty">{t("packOpening.noMatch")}</p> : null}
      {groups.map((group) => (
        <section key={group.key} className="pack-opening-results__group">
          {grouping === ResultGrouping.NONE.value ? null : (
            <h3>
              {group.label} <span>{group.entries.length}</span>
            </h3>
          )}
          <div className="pack-opening-results__grid">
            {group.entries.map(({ card, index }) => (
              <PackResultCard
                key={`${getPackCardKey(card)}-${index}`}
                card={card}
                index={index}
                foilEnabled={foilEnabled}
                onInspect={onInspect}
              />
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
