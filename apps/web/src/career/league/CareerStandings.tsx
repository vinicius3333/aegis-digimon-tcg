import type { CareerLeagueStanding } from "@aegis/shared/career/CareerContracts";
import { useRef } from "react";
import { CareerLeagueDaysLeft } from "@/career/league/CareerLeagueDaysLeft";
import { careerPodiumTiers } from "@/career/league/careerPodiumTiers";
import { CareerStandingAvatar } from "@/career/league/CareerStandingAvatar";
import { usePinnedEdge } from "@/career/league/usePinnedEdge";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/league/standings.css";

type Props = { season: number; endsAt: number; standings: readonly CareerLeagueStanding[] };

export function CareerStandings({ season, endsAt, standings }: Props) {
  const { t, locale } = useTranslation();
  const list = useRef<HTMLOListElement>(null);
  const podium = standings.filter(({ place }) => place <= careerPodiumTiers.length);
  const players = standings.filter(({ place }) => place > careerPodiumTiers.length);
  const ownIndex = standings.findIndex(({ isSelf }) => isSelf);
  const own = standings[ownIndex];
  const { edge, measure } = usePinnedEdge({ list, index: ownIndex - podium.length });
  const previous = standings[ownIndex - 1];
  const isFarBelow = own && previous && own.place > previous.place + 1;
  const gapSide = edge ?? (isFarBelow ? "bottom" : undefined);
  return (
    <section className="career-window career-standings" aria-label={t("career.league.standings")}>
      <header>
        <CareerLeagueDaysLeft season={season} endsAt={endsAt} />
        {own ? (
          <strong>
            {t("career.league.you")} #{own.place.toLocaleString(locale)}
          </strong>
        ) : null}
      </header>
      {podium.length > 0 ? (
        <ol className="career-podium" aria-label={t("ranked.season.podium")}>
          {podium.map((player) => (
            <li key={player.place} value={player.place} aria-current={player.isSelf || undefined}>
              <div className="career-podium__portrait">
                <CareerStandingAvatar player={player} size={84} />
                <span>#{player.place}</span>
              </div>
              <strong title={player.displayName}>{player.displayName}</strong>
              <b>
                {player.rating.toLocaleString(locale)}
                <span className="aegis-sr-only"> {t("career.league.points")}</span>
              </b>
              <small>{t("career.league.record", { wins: player.wins, losses: player.losses })}</small>
            </li>
          ))}
        </ol>
      ) : null}
      {players.length > 0 ? (
        <ol
          ref={list}
          className="career-standings__list"
          style={{ height: `calc(${players.length} * var(--row-height))` }}
          onScroll={measure}
        >
          {players.map((player) => (
            <li
              key={player.place}
              value={player.place}
              aria-current={player.isSelf || undefined}
              data-pinned={player.isSelf ? gapSide : undefined}
            >
              <b>#{player.place.toLocaleString(locale)}</b>
              <CareerStandingAvatar player={player} size={34} />
              <div className="career-standings__player">
                <strong title={player.displayName}>{player.displayName}</strong>
                <small>{t("career.league.record", { wins: player.wins, losses: player.losses })}</small>
              </div>
              <p>
                <strong>{player.rating.toLocaleString(locale)}</strong>
                <small>{t("career.league.points")}</small>
              </p>
            </li>
          ))}
        </ol>
      ) : null}
      {standings.length === 0 ? <p className="career-desk__text">{t("career.league.empty")}</p> : null}
    </section>
  );
}
