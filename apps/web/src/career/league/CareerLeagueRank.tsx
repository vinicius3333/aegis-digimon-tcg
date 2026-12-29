import type { CareerLeague, CareerLeagueEntry } from "@aegis/shared/career/CareerContracts";
import { useState } from "react";
import { CareerLeagueDaysLeft } from "@/career/league/CareerLeagueDaysLeft";
import { CareerLeagueRules } from "@/career/league/CareerLeagueRules";
import { CareerStandingAvatar } from "@/career/league/CareerStandingAvatar";
import { LeagueDesk } from "@/career/league/LeagueDesk";
import { useCountUp } from "@/career/result/useCountUp";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  league: CareerLeague;
  entry: CareerLeagueEntry;
  onShow: (desk: LeagueDesk) => void;
  onManage: () => void;
};

export function CareerLeagueRank({ league, entry, onShow, onManage }: Props) {
  const { t, locale } = useTranslation();
  const [isShowingRules, setIsShowingRules] = useState(false);
  const shownRating = useCountUp({ target: entry.rating, name: "rating" });
  const { season, endsAt, standings } = league;
  const own = standings.find((standing) => standing.isSelf);
  const formatLabel = t("career.league.allSets");
  const productIds = Object.keys(entry.collection.packs).filter((id) => entry.collection.packs[id]! > 0);
  const sealed = productIds.reduce((sum, id) => sum + entry.collection.packs[id]!, 0);
  return (
    <section className="career-rank" aria-label={t("career.league.name", { season })}>
      <header>
        <CareerLeagueDaysLeft season={season} endsAt={endsAt} />
        <span>{t("career.league.week", { week: league.week })}</span>
      </header>
      <div className="career-rank__results">
        {own ? <CareerStandingAvatar player={own} size={68} /> : null}
        <p className="career-rank__score">
          <strong aria-hidden="true">{shownRating.toLocaleString(locale)}</strong>
          <span className="aegis-sr-only">{entry.rating.toLocaleString(locale)}</span> {t("career.league.points")}
          <small>{t("career.league.record", { wins: entry.wins, losses: entry.losses })}</small>
        </p>
        <CareerButton
          icon="trophy"
          value={<HudIcon name="next" size={18} />}
          onClick={() => onShow(LeagueDesk.STANDINGS.value)}
        >
          <span className={own ? "aegis-sr-only" : undefined}>{t("career.league.standings")}</span>
          {own ? <strong data-long={own.place >= 1000 || undefined}>#{own.place.toLocaleString(locale)}</strong> : null}
        </CareerButton>
      </div>
      <CareerButton
        icon="booster"
        packIds={productIds.slice(-3)}
        onClick={() => onShow(LeagueDesk.BOOSTERS.value)}
        value={<HudIcon name="next" size={20} />}
      >
        <strong>{t("career.home.boosters")}</strong>
        <span className="career-rank__inventory">
          <span>
            {t("career.league.toClaim")} <b>{entry.packsLeft}</b>
          </span>
          <span>
            {t("career.league.toOpen")} <b>{sealed}</b>
          </span>
        </span>
      </CareerButton>
      <div className="career-rank__tools">
        <button
          type="button"
          className="career-chip-button"
          aria-haspopup="dialog"
          aria-label={`${t("career.league.sets")}: ${formatLabel}`}
          onClick={() => setIsShowingRules(true)}
        >
          {formatLabel}
          <HudIcon name="info" size={20} />
        </button>
        <button type="button" className="career-chip-button" onClick={onManage}>
          <HudIcon name="decks" size={24} />
          {t("career.home.decks")}
        </button>
      </div>
      {isShowingRules ? <CareerLeagueRules onClose={() => setIsShowingRules(false)} /> : null}
    </section>
  );
}
