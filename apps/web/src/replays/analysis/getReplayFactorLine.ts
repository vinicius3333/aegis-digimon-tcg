import type { ReplayDecisionOption, ReplayRolloutFacts } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { ReplayEvaluationFactor } from "@aegis/shared/replays/analysis/ReplayEvaluationFactor";
import type { Locale } from "@/i18n/locales";
import type { TranslationKey, Translate } from "@/i18n/translationTypes";
import type { ReplayFactorDifference } from "@/replays/analysis/buildDecisionExplanation";

type Params = {
  entry: ReplayFactorDifference;
  reference: ReplayDecisionOption;
  chosen: ReplayDecisionOption;
  locale: Locale;
  t: Translate;
};
type CountLine = { fact: keyof ReplayRolloutFacts; label: TranslationKey };
type FactorCounts = { own: CountLine; opponent?: CountLine & { bothLabel: TranslationKey } };

const FACTOR_COUNTS: Partial<Record<ReplayEvaluationFactor, FactorCounts>> = {
  security: {
    own: { fact: "ownSecurity", label: "replayAnalysis.why.securityOwn" },
    opponent: {
      fact: "opponentSecurity",
      label: "replayAnalysis.why.securityOpponent",
      bothLabel: "replayAnalysis.why.security",
    },
  },
  board: {
    own: { fact: "ownDigimon", label: "replayAnalysis.why.boardOwn" },
    opponent: {
      fact: "opponentDigimon",
      label: "replayAnalysis.why.boardOpponent",
      bothLabel: "replayAnalysis.why.board",
    },
  },
  hand: { own: { fact: "ownHand", label: "replayAnalysis.why.hand" } },
  memory: { own: { fact: "memory", label: "replayAnalysis.why.memory" } },
};

function getCountsLine({ entry, reference, chosen, locale, t }: Params): string | undefined {
  const counts = FACTOR_COUNTS[entry.factor];
  const referenceFacts = reference.facts;
  const chosenFacts = chosen.facts;
  if (counts === undefined || referenceFacts === undefined || chosenFacts === undefined) {
    return undefined;
  }
  const { format } = new Intl.NumberFormat(locale);
  const { own, opponent } = counts;
  const hasChanged = ({ fact }: CountLine) => referenceFacts[fact] !== chosenFacts[fact];
  if (opponent !== undefined && hasChanged(opponent)) {
    const opponentReference = format(referenceFacts[opponent.fact]);
    const opponentChosen = format(chosenFacts[opponent.fact]);
    if (!hasChanged(own)) {
      return t(opponent.label, { reference: opponentReference, chosen: opponentChosen });
    }
    return t(opponent.bothLabel, {
      ownReference: format(referenceFacts[own.fact]),
      ownChosen: format(chosenFacts[own.fact]),
      opponentReference,
      opponentChosen,
    });
  }
  if (hasChanged(own)) {
    return t(own.label, { reference: format(referenceFacts[own.fact]), chosen: format(chosenFacts[own.fact]) });
  }
  return undefined;
}

export function getReplayFactorLine({ entry, reference, chosen, locale, t }: Params): string {
  const countsLine = getCountsLine({ entry, reference, chosen, locale, t });
  if (countsLine !== undefined) {
    return countsLine;
  }
  const definition = Object.values(ReplayEvaluationFactor).find((factor) => factor.value === entry.factor)!;
  return t(entry.difference > 0 ? "replayAnalysis.why.stronger" : "replayAnalysis.why.weaker", {
    factor: t(definition.label),
  });
}
