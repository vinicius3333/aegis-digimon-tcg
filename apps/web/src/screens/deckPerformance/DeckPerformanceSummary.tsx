import type { MatchWinRate } from "@aegis/shared/replays";
import { useTranslation } from "@/i18n/useTranslation";

type Params = { stats: MatchWinRate | undefined };

export function DeckPerformanceSummary({ stats }: Params) {
  const { t, locale } = useTranslation();
  if (!stats?.matches) {
    return <p className="deck-performance-summary__empty">{t("deck.performance.empty")}</p>;
  }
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
    </div>
  );
}
