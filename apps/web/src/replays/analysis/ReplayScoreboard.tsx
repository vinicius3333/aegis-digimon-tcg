import type { ReactNode } from "react";
import type { MatchReplay } from "@aegis/shared/replays";
import type { Seat } from "@aegis/shared/schema/enums";
import { HelpTip } from "@/design/HelpTip";
import { LogCardThumbnail } from "@/game/log/LogCardThumbnail";
import { useTranslation } from "@/i18n/useTranslation";
import { getReplayAccuracy } from "@/replays/analysis/getReplayAccuracy";

type Props = { replay: MatchReplay; result: string; advantage: number; children: ReactNode };

const SEATS = [0, 1] as const satisfies readonly Seat[];

export function ReplayScoreboard({ replay, result, advantage, children }: Props) {
  const { t } = useTranslation();
  const accuracies = SEATS.map((seat) => getReplayAccuracy({ decisions: replay.decisions ?? [], seat }));

  function renderAccuracy(seat: Seat) {
    const accuracy = accuracies[seat];
    return (
      <strong data-rated={accuracy !== undefined}>{accuracy === undefined ? "–" : `${accuracy.accuracy}%`}</strong>
    );
  }

  return (
    <section className="replay-scoreboard" aria-labelledby="replay-analysis-decided">
      <h3 id="replay-analysis-decided" className="aegis-sr-only">
        {t("replayAnalysis.decided")}
      </h3>
      <div className="replay-scoreboard__players">
        {SEATS.map((seat) => {
          const cardId = replay.deckIcons?.[seat];
          return (
            <div key={seat} data-seat={seat} data-winner={replay.winnerSeat === seat || undefined}>
              {cardId ? <LogCardThumbnail cardId={cardId} /> : null}
              <span title={replay.players[seat]}>{replay.players[seat]}</span>
            </div>
          );
        })}
      </div>
      <div className="replay-scoreboard__balance" aria-hidden="true">
        <span style={{ transform: `scaleX(${advantage})` }} />
      </div>
      {accuracies.some(Boolean) ? (
        <div className="replay-scoreboard__accuracy">
          {renderAccuracy(0)}
          <HelpTip
            label={t("replayAnalysis.accuracy")}
            triggerClassName="replay-analysis__term"
            trigger={t("replayAnalysis.accuracy")}
          >
            <strong>{t("replayAnalysis.accuracy")}</strong>
            <p>{t("replayAnalysis.accuracyHelp")}</p>
            {SEATS.map((seat) => {
              const rated = accuracies[seat]?.rated;
              return rated === undefined ? null : (
                <p key={seat} className="replay-analysis__tip-note">
                  {`${replay.players[seat]} · ${t("replayAnalysis.accuracyRated", { count: rated })}`}
                </p>
              );
            })}
          </HelpTip>
          {renderAccuracy(1)}
        </div>
      ) : null}
      <p className="replay-scoreboard__result">{result}</p>
      {children}
    </section>
  );
}
