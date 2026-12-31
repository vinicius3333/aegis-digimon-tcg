import type { ReplayDecisionOption, ReplayRolloutFacts } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { ReplayEvaluationFactor } from "@aegis/shared/replays/analysis/ReplayEvaluationFactor";
import type { Translate, TranslationKey } from "@/i18n/translationTypes";

type Params = {
  factor: ReplayEvaluationFactor;
  better: ReplayDecisionOption;
  chosen: ReplayDecisionOption;
  t: Translate;
};
type CountReason = { fact: keyof ReplayRolloutFacts; label: TranslationKey };
type FactorReasons = { own: CountReason; opponent?: CountReason & { bothLabel: TranslationKey } };

const MIN_AVERAGE_CHANGE = 0.25;
const FACTOR_REASONS: Partial<Record<ReplayEvaluationFactor, FactorReasons>> = {
  security: {
    own: { fact: "ownSecurity", label: "replayAnalysis.review.securityOwn" },
    opponent: {
      fact: "opponentSecurity",
      label: "replayAnalysis.review.securityOpponent",
      bothLabel: "replayAnalysis.review.security",
    },
  },
  board: {
    own: { fact: "ownDigimon", label: "replayAnalysis.review.boardOwn" },
    opponent: {
      fact: "opponentDigimon",
      label: "replayAnalysis.review.boardOpponent",
      bothLabel: "replayAnalysis.review.board",
    },
  },
  hand: { own: { fact: "ownHand", label: "replayAnalysis.review.hand" } },
  memory: { own: { fact: "memory", label: "replayAnalysis.review.memory" } },
};

function findCountLabel({ factor, better, chosen }: Omit<Params, "t">): TranslationKey | undefined {
  const reasons = FACTOR_REASONS[factor];
  const betterFacts = better.facts;
  const chosenFacts = chosen.facts;
  if (reasons === undefined || betterFacts === undefined || chosenFacts === undefined) {
    return undefined;
  }
  const { own, opponent } = reasons;
  const ownGains = betterFacts[own.fact] - chosenFacts[own.fact] >= MIN_AVERAGE_CHANGE;
  if (opponent !== undefined && chosenFacts[opponent.fact] - betterFacts[opponent.fact] >= MIN_AVERAGE_CHANGE) {
    return ownGains ? opponent.bothLabel : opponent.label;
  }
  return ownGains ? own.label : undefined;
}

export function getReplayReviewReason({ factor, better, chosen, t }: Params): string {
  const countLabel = findCountLabel({ factor, better, chosen });
  if (countLabel !== undefined) {
    return t(countLabel);
  }
  const definition = Object.values(ReplayEvaluationFactor).find((entry) => entry.value === factor)!;
  return t("replayAnalysis.why.stronger", { factor: t(definition.label) });
}
