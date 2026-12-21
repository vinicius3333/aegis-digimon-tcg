import type { DeckPerformanceRecord } from "@aegis/shared/decks/DeckPerformanceRecord";
import { CoverThumb } from "@/design/cards";
import { Icons } from "@/design/icons";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Params = { record: DeckPerformanceRecord | undefined };

export function DeckPerformanceSummary({ record }: Params) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  if (!record?.stats.matches) {
    return <p className="deck-performance-summary__empty">{t("deck.performance.empty")}</p>;
  }
  const { stats, mvp } = record;
  const winRate = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    (stats.wins / stats.matches) * 100,
  );
  const items = [
    { key: "matches", label: t("deck.performance.matches"), value: stats.matches },
    { key: "wins", label: t("profile.filter.win"), value: stats.wins },
    { key: "losses", label: t("profile.filter.loss"), value: stats.losses },
    { key: "winRate", label: t("deck.performance.winRate"), value: `${winRate}%` },
  ];
  return (
    <div className="deck-performance-summary">
      <dl className="deck-performance-summary__stats">
        {items.map((item) => (
          <div key={item.key} className="deck-performance-summary__item" data-stat={item.key}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      <div className="deck-performance-summary__bar" aria-hidden="true">
        <span style={{ width: `${(stats.wins / stats.matches) * 100}%` }} />
      </div>
      {mvp ? (
        <div className="deck-performance-summary__mvp">
          <span className="deck-performance-summary__art" aria-hidden="true">
            <CoverThumb coverCardId={mvp.cardId} sigilSize={24} objectPosition="50% 20%" />
          </span>
          <div>
            <div className="deck-performance-summary__name">
              <span className="deck-performance-summary__badge">
                <Icons.Trophy size={13} />
                MVP
              </span>
              <strong>{getCardName(mvp.cardId)}</strong>
            </div>
            <span>
              {mvp.cardId} ·{" "}
              {mvp.winningAttacks === 1
                ? t("deck.performance.oneWinningAttack")
                : t("deck.performance.winningAttacks", { count: mvp.winningAttacks.toLocaleString(locale) })}
            </span>
          </div>
        </div>
      ) : (
        <p className="deck-performance-summary__empty">{t("deck.performance.mvpHint")}</p>
      )}
    </div>
  );
}
