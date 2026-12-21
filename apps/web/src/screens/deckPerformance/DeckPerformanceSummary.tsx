import type { DeckPerformanceRecord } from "@aegis/shared/decks/DeckPerformanceRecord";
import { CoverThumb } from "@/design/cards";
import { Icons } from "@/design/icons";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Params = { record: DeckPerformanceRecord | undefined; loaded: boolean };

export function DeckPerformanceSummary({ record, loaded }: Params) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  if (!record?.stats.matches) {
    return (
      <>
        <div role="cell" className="deck-performance-empty">
          {loaded ? t("deck.performance.empty") : "—"}
        </div>
        <div role="cell" className="deck-performance-missing">
          —
        </div>
      </>
    );
  }
  const { stats, mvp } = record;
  const winRate = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(
    stats.wins / stats.matches,
  );
  return (
    <>
      <div className="deck-performance-record" role="cell">
        <dl className="deck-performance-record__totals">
          <div className="deck-performance-record__rate">
            <dt className="aegis-sr-only">{t("deck.performance.winRate")}</dt>
            <dd>{winRate}</dd>
          </div>
          <div>
            <dt>{t("deck.performance.matches")}</dt>
            <dd>{stats.matches}</dd>
          </div>
        </dl>
        <div className="deck-performance-record__bar" aria-hidden="true">
          <span style={{ flexGrow: stats.wins }} />
          {stats.draws > 0 ? <span style={{ flexGrow: stats.draws }} /> : null}
          <span style={{ flexGrow: stats.losses }} />
        </div>
        <dl className="deck-performance-record__outcomes">
          <div>
            <dt>{t("profile.filter.win")}</dt>
            <dd>{stats.wins}</dd>
          </div>
          {stats.draws > 0 ? (
            <div>
              <dt>{t("profile.filter.draw")}</dt>
              <dd>{stats.draws}</dd>
            </div>
          ) : null}
          <div>
            <dt>{t("profile.filter.loss")}</dt>
            <dd>{stats.losses}</dd>
          </div>
        </dl>
      </div>
      {mvp ? (
        <div className="deck-performance-mvp" role="cell">
          <span className="deck-performance-mvp__art" aria-hidden="true">
            <CoverThumb coverCardId={mvp.cardId} sigilSize={24} objectPosition="50% 20%" />
          </span>
          <div className="deck-performance-mvp__info">
            <span className="deck-performance-mvp__badge">
              <Icons.Trophy size={14} />
              MVP
            </span>
            <span className="deck-performance-mvp__code">{mvp.cardId}</span>
            <strong>{getCardName(mvp.cardId)}</strong>
            <span className="deck-performance-mvp__count">
              {mvp.winningAttacks === 1
                ? t("deck.performance.oneWinningAttack")
                : t("deck.performance.winningAttacks", { count: mvp.winningAttacks.toLocaleString(locale) })}
            </span>
          </div>
        </div>
      ) : (
        <div className="deck-performance-empty" role="cell">
          {t("deck.performance.mvpHint")}
        </div>
      )}
    </>
  );
}
