import { useTranslation } from "@/i18n/useTranslation";
import type { CSSProperties } from "react";
import { type BoosterBox, BOOSTER_BOX_PACK_COUNT } from "@/packOpening/BoosterProgress";
import { findBestPull } from "@/packOpening/findBestPull";
import { findPackRarity } from "@aegis/shared/packOpening/findPackRarity";
import { getPackCardKey } from "@/packOpening/getPackCardKey";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";

type Props = {
  totalPacks?: number;
  allocated?: boolean;
  progress: BoosterBox | undefined;
  availableCards: readonly PackCard[];
  onViewPack: (cards: PackCard[]) => void;
};

export function PackOpeningProgress({
  progress,
  availableCards,
  onViewPack,
  totalPacks = BOOSTER_BOX_PACK_COUNT,
  allocated = false,
}: Props) {
  const { t } = useTranslation();
  const packs = progress?.packs ?? [];
  const owned = new Set(packs.flatMap((pack) => pack.cards.map(getPackCardKey)));
  const eligible = new Map(availableCards.map((card) => [getPackCardKey(card), card]));
  const collected = [...owned].filter((key) => eligible.has(key)).length;
  const percent = eligible.size === 0 ? 0 : Math.round((collected / eligible.size) * 100);
  return (
    <section
      className="pack-opening-progress"
      aria-label={allocated ? t("sealed.packProgress") : t("packOpening.practiceProgress")}
    >
      <header className="pack-opening-progress__header">
        <div>
          <h2>{allocated ? t("sealed.packProgress") : t("packOpening.box")}</h2>
          <p>{t("packOpening.boxOpened", { opened: packs.length, total: totalPacks })}</p>
        </div>
        {eligible.size > 0 ? (
          <p className="pack-opening-progress__count">
            <span className="pack-opening-progress__value">
              <strong>{collected}</strong> / {eligible.size}
            </span>
            <span>{t("packOpening.artworks")}</span>
          </p>
        ) : null}
      </header>
      {eligible.size > 0 ? (
        <div
          className="pack-opening-progress__bar"
          role="progressbar"
          aria-label={t("packOpening.setProgress")}
          aria-valuemin={0}
          aria-valuemax={eligible.size}
          aria-valuenow={collected}
          aria-valuetext={t("packOpening.collected", { percent })}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      ) : null}
      {packs.length > 0 ? (
        <details className="pack-opening-progress__packs">
          <summary>
            {t("packOpening.openedPacks")} ({packs.length})
          </summary>
          <ul>
            {packs.map((pack, index) => {
              const cards = pack.cards.flatMap((card) => {
                const found = eligible.get(getPackCardKey(card));
                return found ? [found] : [];
              });
              const best = findBestPull(cards);
              const rarity = findPackRarity(best?.rarity);
              const alternateArts = pack.cards.filter((card) => card.artId).length;
              return (
                <li key={index}>
                  <button
                    type="button"
                    className="pack-opening-progress__pack"
                    style={{ "--pack-rarity-color": rarity?.glowColor ?? "var(--ds-line-strong)" } as CSSProperties}
                    onClick={() => onViewPack(cards)}
                  >
                    <span className="pack-opening-progress__pack-name">
                      {t("packOpening.packNumber")} {index + 1}
                    </span>
                    <span className="pack-opening-progress__pack-meta">
                      <span className="pack-opening-progress__rarity">{rarity?.value ?? "—"}</span>
                      {alternateArts > 0 ? (
                        <span className="pack-opening-progress__badge">{alternateArts} AA</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
