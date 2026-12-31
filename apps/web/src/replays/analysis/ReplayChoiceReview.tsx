import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { ReplayDecisionQuality } from "@aegis/shared/replays/analysis/ReplayDecisionQuality";
import type { Seat } from "@aegis/shared/schema/enums";
import { HelpTip } from "@/design/HelpTip";
import { useTranslation } from "@/i18n/useTranslation";
import { buildDecisionExplanation } from "@/replays/analysis/buildDecisionExplanation";
import { findReplayChoicesToReview } from "@/replays/analysis/findReplayChoicesToReview";
import { getReplayDecisionOptionLabel } from "@/replays/analysis/getReplayDecisionOptionLabel";
import { getReplayReviewReason } from "@/replays/analysis/getReplayReviewReason";
import { ReplayDecisionQualityGlyph } from "@/replays/analysis/ReplayDecisionQualityGlyph";
import { ReplayDecisionQualityTip } from "@/replays/analysis/ReplayDecisionQualityTip";
import { ReplayOptionThumbnail } from "@/replays/analysis/ReplayOptionThumbnail";

type Props = { replay: MatchReplay; onReview: (decision: ReplayDecisionPoint) => void };

const SEATS = [0, 1] as const satisfies readonly Seat[];

export function ReplayChoiceReview({ replay, onReview }: Props) {
  const { t } = useTranslation();
  const rated = (replay.decisions ?? []).filter((decision) => decision.quality !== undefined);
  if (rated.length === 0) {
    return null;
  }
  const seats = SEATS.filter((seat) => rated.some((decision) => decision.seat === seat));
  const rows = Object.values(ReplayDecisionQuality)
    .map((definition) => ({
      definition,
      counts: seats.map(
        (seat) => rated.filter((decision) => decision.seat === seat && decision.quality === definition.value).length,
      ),
    }))
    .filter(({ counts }) => counts.some((count) => count > 0));
  const choices = findReplayChoicesToReview({ decisions: rated }).sort(
    (first, second) => (second.loss ?? 0) - (first.loss ?? 0),
  );

  function renderChoice(decision: ReplayDecisionPoint) {
    const explanation = buildDecisionExplanation({ decision });
    if (explanation === undefined) {
      return null;
    }
    const { chosen, reference, factors } = explanation;
    const reason = factors.find((entry) => entry.difference > 0);
    const amount = Math.round((decision.loss ?? 0) * 100);
    const margin = Math.round((decision.lossMargin ?? 0) * 100);
    return (
      <li key={decision.inputIndex}>
        <button type="button" onClick={() => onReview(decision)}>
          <ReplayOptionThumbnail option={chosen} />
          <span className="replay-analysis__choice">
            <span className="replay-analysis__choice-meta">
              <span className="replay-analysis__seat-dot" data-seat={decision.seat} aria-hidden="true" />
              <span className="aegis-sr-only">{replay.players[decision.seat]}</span>
              {t("replayAnalysis.players.turn", { turn: decision.turn })}
              <span className="replay-analysis__loss">
                <ReplayDecisionQualityGlyph quality={decision.quality!} />
                <span aria-hidden="true">
                  {`−${amount}%`} <small>±{margin}</small>
                </span>
                <span className="aegis-sr-only">{t("replayAnalysis.lostRange", { amount, margin })}</span>
              </span>
            </span>
            <strong>{getReplayDecisionOptionLabel({ option: chosen, t })}</strong>
            <span>
              {t("replayAnalysis.review.better", { option: getReplayDecisionOptionLabel({ option: reference, t }) })}
            </span>
            {reason === undefined ? null : (
              <small>{getReplayReviewReason({ factor: reason.factor, better: reference, chosen, t })}</small>
            )}
          </span>
        </button>
      </li>
    );
  }

  return (
    <>
      <section className="replay-analysis__section" aria-labelledby="replay-analysis-ratings">
        <h3 id="replay-analysis-ratings">{t("replayAnalysis.review.ratings")}</h3>
        <table className="replay-analysis__ratings">
          <thead>
            <tr>
              <th scope="col">
                <span className="aegis-sr-only">{t("replayAnalysis.review.rating")}</span>
              </th>
              {seats.map((seat) => (
                <th key={seat} scope="col" data-seat={seat}>
                  <span className="replay-analysis__seat-dot" aria-hidden="true" />
                  {replay.players[seat]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ definition, counts }) => (
              <tr key={definition.value}>
                <th scope="row">
                  <ReplayDecisionQualityTip quality={definition.value} showsLabel />
                </th>
                {counts.map((count, position) => (
                  <td key={seats[position]}>{count}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="replay-analysis__section" aria-labelledby="replay-analysis-review">
        <div className="replay-analysis__heading">
          <h3 id="replay-analysis-review">{t("replayAnalysis.review.title")}</h3>
          <HelpTip label={t("replayAnalysis.review.helpLabel")}>
            <strong>{t("replayAnalysis.review.title")}</strong>
            <p>{t("replayAnalysis.review.help")}</p>
          </HelpTip>
        </div>
        {choices.length === 0 ? (
          <p className="replay-analysis__hint">{t("replayAnalysis.review.none")}</p>
        ) : (
          <ol className="replay-analysis__moments">{choices.map(renderChoice)}</ol>
        )}
      </section>
    </>
  );
}
