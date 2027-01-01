import { useState } from "react";
import { Play, Star } from "lucide-react";
import type { MatchReplay } from "@aegis/shared/replays";
import { ReplayDecisionAction } from "@aegis/shared/replays/analysis/ReplayDecisionAction";
import { ReplayDecisionContext } from "@aegis/shared/replays/analysis/ReplayDecisionContext";
import type { ReplayDecisionOption, ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { Icons } from "@/design/icons";
import { Button } from "@/design/primitives";
import { cardName } from "@/design/theme";
import { useTranslation } from "@/i18n/useTranslation";
import type { Translate } from "@/i18n/translationTypes";
import { findReplayChoicesToReview } from "@/replays/analysis/findReplayChoicesToReview";
import { getReplayDecisionOptionLabel } from "@/replays/analysis/getReplayDecisionOptionLabel";
import { ReplayDecisionQualityTip } from "@/replays/analysis/ReplayDecisionQualityTip";
import { ReplayDecisionWhyTip } from "@/replays/analysis/ReplayDecisionWhyTip";
import { ReplayOptionThumbnail } from "@/replays/analysis/ReplayOptionThumbnail";

type Props = {
  replay: MatchReplay;
  index: number;
  onSeek: (index: number) => void;
  onShowLine: (decision: ReplayDecisionPoint) => Promise<void>;
};

type OptionProps = { option: ReplayDecisionOption; chosen: boolean; revealed: boolean; best: boolean };

function getContextLabel({ decision, t }: { decision: ReplayDecisionPoint; t: Translate }): string {
  const definition = Object.values(ReplayDecisionContext).find((entry) => entry.value === decision.context)!;
  const context = t(definition.label);
  return decision.sourceCardId === undefined ? context : `${context} · ${cardName(decision.sourceCardId)}`;
}

function DecisionOption({ option, chosen, revealed, best }: OptionProps) {
  const { t } = useTranslation();
  const showsRoute = option.action === ReplayDecisionAction.DIGIVOLVE.value && option.text !== undefined;
  return (
    <li data-chosen={chosen || undefined} data-best={(revealed && best) || undefined}>
      <ReplayOptionThumbnail option={option} />
      <span className="replay-analysis__option-label">
        {getReplayDecisionOptionLabel({ option, t })}
        {showsRoute ? <small>{option.text}</small> : null}
      </span>
      {revealed && best ? <Star size={14} role="img" aria-label={t("replayAnalysis.bestOption")} /> : null}
      {revealed && option.value !== undefined ? (
        <span className="replay-analysis__value" title={t("replayAnalysis.valueHelp")}>
          {Math.round(option.value * 100)}%
        </span>
      ) : null}
      {option.cost === undefined ? null : (
        <span className="replay-analysis__cost" title={t("replayAnalysis.cost", { cost: option.cost })}>
          {option.cost}
        </span>
      )}
    </li>
  );
}

function isHiddenCard({ action, cardId }: ReplayDecisionOption): boolean {
  return action === ReplayDecisionAction.SELECT_CARD.value && cardId === undefined;
}

function getVerdictText({ decision, t }: { decision: ReplayDecisionPoint; t: Translate }): string {
  const amount = Math.round((decision.loss ?? 0) * 100);
  if (amount <= 0) {
    return t("replayAnalysis.topPick");
  }
  return t("replayAnalysis.lostRange", {
    amount,
    margin: Math.round((decision.lossMargin ?? 0) * 100),
  });
}

export function ReplayDecisionList({ replay, index, onSeek, onShowLine }: Props) {
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
  const [failedLine, setFailedLine] = useState<number>();
  const turn = replay.frames[index]?.state.turnCount ?? 0;

  function toggle(inputIndex: number) {
    setRevealed((previous) => {
      const next = new Set(previous);
      if (!next.delete(inputIndex)) {
        next.add(inputIndex);
      }
      return next;
    });
  }

  async function showLine(decision: ReplayDecisionPoint) {
    setFailedLine(undefined);
    setRevealed((previous) => new Set(previous).add(decision.inputIndex));
    try {
      await onShowLine(decision);
    } catch {
      setFailedLine(decision.inputIndex);
    }
  }

  if (replay.decisions === undefined) {
    return <p className="replay-analysis__hint">{t("replayAnalysis.unavailable")}</p>;
  }
  const decisions = replay.decisions.filter((decision) => decision.turn === turn);
  const current = decisions.filter((decision) => decision.frameIndex <= index).at(-1);
  const choicesToReview = findReplayChoicesToReview({ decisions: replay.decisions });
  const previousChoice = choicesToReview.filter((decision) => decision.frameIndex < index).at(-1);
  const nextChoice = choicesToReview.find((decision) => decision.frameIndex > index);
  return (
    <section className="replay-analysis__section" aria-labelledby="replay-analysis-decisions">
      <div className="replay-analysis__heading" data-sticky>
        <h3 id="replay-analysis-decisions">{t("replayAnalysis.decisionsFor", { turn })}</h3>
        {choicesToReview.length === 0 ? null : (
          <div role="group" aria-label={t("replayAnalysis.review.title")}>
            <span>{t("replayAnalysis.review.count", { count: choicesToReview.length })}</span>
            <Button
              size="sm"
              variant="ghost"
              icon={Icons.ChevronLeft}
              aria-label={t("replayAnalysis.review.previous")}
              title={t("replayAnalysis.review.previous")}
              disabled={previousChoice === undefined}
              onClick={() => previousChoice && onSeek(previousChoice.frameIndex)}
            />
            <Button
              size="sm"
              variant="ghost"
              icon={Icons.ChevronRight}
              aria-label={t("replayAnalysis.review.next")}
              title={t("replayAnalysis.review.next")}
              disabled={nextChoice === undefined}
              onClick={() => nextChoice && onSeek(nextChoice.frameIndex)}
            />
          </div>
        )}
      </div>
      {decisions.length === 0 ? <p className="replay-analysis__hint">{t("replayAnalysis.noDecisions")}</p> : null}
      <ol className="replay-analysis__decisions">
        {decisions.map((decision) => {
          const others = decision.options.flatMap((option, position) =>
            decision.chosen.includes(position) ? [] : [{ option, position }],
          );
          const shown = revealed.has(decision.inputIndex);
          const showPrompt =
            decision.prompt !== undefined &&
            (decision.sourceCardId === undefined || decision.prompt !== cardName(decision.sourceCardId));
          return (
            <li
              key={decision.inputIndex}
              data-seat={decision.seat}
              aria-current={decision === current ? "step" : undefined}
            >
              <button type="button" className="replay-analysis__decision" onClick={() => onSeek(decision.frameIndex)}>
                <span className="replay-analysis__seat-dot" aria-hidden="true" />
                <span className="replay-analysis__decision-player">{replay.players[decision.seat]}</span>
                <span className="replay-analysis__decision-context">{getContextLabel({ decision, t })}</span>
                <span className="replay-analysis__action">
                  {t("replayAnalysis.decisionAt", { action: decision.frameIndex + 1 })}
                </span>
              </button>
              {showPrompt ? <p className="replay-analysis__prompt">{decision.prompt}</p> : null}
              <ul className="replay-analysis__options" aria-label={t("replayAnalysis.chosen")}>
                {decision.chosen.length === 0 ? (
                  <li data-chosen>
                    <span className="replay-analysis__option-label">{t("replayAnalysis.noSelection")}</span>
                  </li>
                ) : (
                  decision.chosen.map((position) => (
                    <DecisionOption
                      key={position}
                      option={decision.options[position]!}
                      chosen
                      revealed={shown}
                      best={position === decision.bestOption}
                    />
                  ))
                )}
              </ul>
              {decision.quality === undefined ? null : (
                <div className="replay-analysis__verdict">
                  <ReplayDecisionQualityTip quality={decision.quality} />
                  <p>{getVerdictText({ decision, t })}</p>
                  <ReplayDecisionWhyTip decision={decision} />
                  {decision.bestOption === undefined ? null : (
                    <Button size="sm" variant="ghost" aria-pressed={shown} onClick={() => toggle(decision.inputIndex)}>
                      {t(shown ? "replayAnalysis.hideBest" : "replayAnalysis.showBest")}
                    </Button>
                  )}
                </div>
              )}
              {decision.bestLine === undefined ? null : (
                <Button
                  size="sm"
                  variant="secondary"
                  className="replay-analysis__line"
                  icon={Play}
                  onClick={() => void showLine(decision)}
                >
                  {t("replayAnalysis.line.show")}
                </Button>
              )}
              {failedLine === decision.inputIndex ? (
                <p className="replay-analysis__hint" role="alert">
                  {t("replayAnalysis.line.failed")}
                </p>
              ) : null}
              {others.length === 0 && !decision.options.some(isHiddenCard) ? (
                <p className="replay-analysis__hint">{t("replayAnalysis.onlyOption")}</p>
              ) : null}
              {others.length === 0 ? null : (
                <details
                  className="replay-analysis__alternatives"
                  open={decision.context === ReplayDecisionContext.MAIN.value || shown}
                >
                  <summary>{t("replayAnalysis.otherOptions", { count: others.length })}</summary>
                  <ul className="replay-analysis__options">
                    {others.map(({ option, position }) => (
                      <DecisionOption
                        key={position}
                        option={option}
                        chosen={false}
                        revealed={shown}
                        best={position === decision.bestOption}
                      />
                    ))}
                  </ul>
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
