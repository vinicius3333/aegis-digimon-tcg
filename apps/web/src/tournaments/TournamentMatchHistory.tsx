import { Badge, Button, Panel } from "@/design/primitives";
import { MenuButton } from "@/design/MenuButton";
import { Icons } from "@/design/icons";
import { useTranslation } from "@/i18n/useTranslation";
import { describePresence } from "@/tournaments/describePresence";
import { matchStatusKey } from "@/tournaments/labels";
import { isTournamentSeriesLive } from "@/tournaments/isTournamentSeriesLive";
import type { TournamentSpectateTarget } from "@/tournaments/TournamentSpectateTarget";
import { TournamentWatchButton } from "@/tournaments/TournamentWatchButton";
import type { TournamentDetail } from "@/tournaments/types";

type Props = {
  detail: Pick<TournamentDetail, "matches" | "series" | "participants"> &
    Partial<Pick<TournamentDetail, "id" | "canSpectate">>;
  onWatchMatch?: (target: TournamentSpectateTarget) => void;
  onOpenReplay?: (gameId: string) => void;
};

export function TournamentMatchHistory({ detail, onWatchMatch, onOpenReplay }: Props) {
  const { t, locale } = useTranslation();
  return (
    <Panel>
      <h3>{t("tournaments.detail.matches")}</h3>
      {detail.matches.length === 0 ? (
        <p>{t("tournaments.detail.noMatches")}</p>
      ) : (
        <ul className="tournaments-matches">
          {detail.matches.map((match) => {
            const series = detail.series?.find((entry) => entry.matchId === match.id);
            const names = ([0, 1] as const).map((seat) => {
              const participantId = series?.participantIds?.[seat];
              const accountId = seat === 0 ? match.player0AccountId : match.player1AccountId;
              return (
                detail.participants.find(
                  (participant) =>
                    participant.id === participantId || (accountId !== null && participant.accountId === accountId),
                )?.displayName ??
                (match.status === "bye" ? t("tournaments.myMatch.bye") : t("tournaments.myMatch.opponentUnknown"))
              );
            });
            const winnerId =
              series?.winnerSeat === 0 || series?.winnerSeat === 1
                ? series.participantIds?.[series.winnerSeat]
                : undefined;
            const winnerAccountId = series?.winnerParticipantId ?? match.winnerAccountId;
            const live = isTournamentSeriesLive(series);
            const statusKey = series?.needsOrganizerDecision
              ? "tournaments.matchState.needsOrganizerDecision"
              : matchStatusKey(match.status);
            const presentAt = match.status === "bye" ? undefined : series?.presentAt;
            const winner = detail.participants.find(
              (participant) =>
                participant.id === winnerId || (winnerAccountId !== null && participant.accountId === winnerAccountId),
            );
            return (
              <li key={match.id}>
                <span>{t("tournaments.pairings.table", { round: match.round, table: match.position + 1 })}</span>
                <span className="tournaments-match-players">
                  {names[0]} · {names[1]}
                </span>
                {series ? (
                  <span>
                    {series.wins0} - {series.wins1}
                  </span>
                ) : null}
                {live ? <Badge tone="danger">{t("tournaments.spectators.live")}</Badge> : <Badge>{t(statusKey)}</Badge>}
                {winner ? <strong>{t("tournaments.history.winner", { player: winner.displayName })}</strong> : null}
                {presentAt?.some((at) => at !== null) ? (
                  <small className="tournaments-match-presence">
                    {t("tournaments.history.ready", {
                      times: names
                        .map((player, seat) => describePresence({ player, at: presentAt[seat] ?? null, locale, t }))
                        .join(" · "),
                    })}
                  </small>
                ) : null}
                {live && detail.id && detail.canSpectate && onWatchMatch ? (
                  <TournamentWatchButton
                    target={{ tournamentId: detail.id, matchId: match.id }}
                    players={`${names[0]} · ${names[1]}`}
                    onWatch={onWatchMatch}
                  />
                ) : null}
                {onOpenReplay && series?.replayGameIds?.length ? (
                  <TournamentReplayControl
                    gameIds={series.replayGameIds}
                    players={`${names[0]} · ${names[1]}`}
                    onOpenReplay={onOpenReplay}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

type ReplayControlProps = {
  gameIds: readonly string[];
  players: string;
  onOpenReplay: (gameId: string) => void;
};

function TournamentReplayControl({ gameIds, players, onOpenReplay }: ReplayControlProps) {
  const { t } = useTranslation();
  const [onlyGame] = gameIds;
  if (gameIds.length === 1 && onlyGame) {
    return (
      <Button
        className="tournaments-match-replay"
        variant="secondary"
        size="sm"
        icon={Icons.Play}
        aria-label={t("tournaments.history.replayGameFor", { game: 1, players })}
        onClick={() => onOpenReplay(onlyGame)}
      >
        {t("tournaments.history.replay")}
      </Button>
    );
  }
  return (
    <span className="tournaments-match-replay">
      <MenuButton
        label={t("tournaments.history.replay")}
        ariaLabel={t("tournaments.history.replaysFor", { players })}
        menuLabel={t("tournaments.history.replays")}
        icon={Icons.Play}
        items={gameIds.map((gameId, index) => ({
          key: gameId,
          label: t("tournaments.history.game", { game: index + 1 }),
          ariaLabel: t("tournaments.history.replayGameFor", { game: index + 1, players }),
          onSelect: () => onOpenReplay(gameId),
        }))}
      />
    </span>
  );
}
