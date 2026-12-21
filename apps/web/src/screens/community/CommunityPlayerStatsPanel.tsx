import { MATCH_HISTORY_LIMIT } from "@aegis/shared";
import type { CommunityPlayerStats } from "@aegis/shared/decks/CommunityPlayerStats";
import { Panel } from "@/design/surfaces";
import { useTranslation } from "@/i18n/useTranslation";
import type { TranslationKey } from "@/i18n/translationTypes";

type CommunityPlayerStatsPanelParams = { stats: CommunityPlayerStats };

export function CommunityPlayerStatsPanel({ stats }: CommunityPlayerStatsPanelParams) {
  const { t, locale } = useTranslation();
  const count = (value: number) => value.toLocaleString(locale);
  const winRate = stats.matches
    ? new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(stats.wins / stats.matches)
    : "—";
  const entries: { key: TranslationKey; value: string }[] = [
    { key: "profile.stats.matches", value: count(stats.matches) },
    { key: "profile.stats.wins", value: count(stats.wins) },
    { key: "profile.stats.winRate", value: winRate },
    {
      key: "publicProfile.ranked",
      value: `${count(stats.rankedWins)}–${count(stats.rankedLosses)}–${count(stats.rankedDraws)}`,
    },
    { key: "publicProfile.tournamentsWon", value: count(stats.tournamentsWon) },
  ];
  return (
    <Panel as="section" className="community-player-stats" aria-labelledby="community-player-stats-title">
      <h3 id="community-player-stats-title" className="community-player-page__title">
        {t("publicProfile.statsTitle")}
      </h3>
      <dl className="community-player-stats__list">
        {entries.map((entry) => (
          <div key={entry.key}>
            <dt>{t(entry.key)}</dt>
            <dd>{entry.value}</dd>
          </div>
        ))}
      </dl>
      <p className="community-player-stats__scope">{t("publicProfile.statsScope", { limit: MATCH_HISTORY_LIMIT })}</p>
    </Panel>
  );
}
