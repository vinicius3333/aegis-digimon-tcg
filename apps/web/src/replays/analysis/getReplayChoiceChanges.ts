import type { ReplayRolloutFacts } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import type { ReplayEvaluationFactor } from "@aegis/shared/replays/analysis/ReplayEvaluationFactor";
import type { TranslationKey } from "@/i18n/translationTypes";
import type { ReplayDecisionExplanation } from "@/replays/analysis/buildDecisionExplanation";

type Params = { explanation: ReplayDecisionExplanation };
type Change = { gain: TranslationKey; cost: TranslationKey };
type CountChange = Change & { fact: keyof ReplayRolloutFacts; lowerIsBetter?: true };
export type ReplayChoiceChanges = { gains: TranslationKey[]; costs: TranslationKey[] };

const MIN_AVERAGE_CHANGE = 0.25;
const COUNT_CHANGES: Partial<Record<ReplayEvaluationFactor, readonly CountChange[]>> = {
  board: [
    { fact: "ownDigimon", gain: "replayAnalysis.change.ownDigimonMore", cost: "replayAnalysis.change.ownDigimonFewer" },
    {
      fact: "opponentDigimon",
      lowerIsBetter: true,
      gain: "replayAnalysis.change.opponentDigimonFewer",
      cost: "replayAnalysis.change.opponentDigimonMore",
    },
  ],
  security: [
    {
      fact: "ownSecurity",
      gain: "replayAnalysis.change.ownSecurityMore",
      cost: "replayAnalysis.change.ownSecurityLess",
    },
    {
      fact: "opponentSecurity",
      lowerIsBetter: true,
      gain: "replayAnalysis.change.opponentSecurityLess",
      cost: "replayAnalysis.change.opponentSecurityMore",
    },
  ],
  hand: [{ fact: "ownHand", gain: "replayAnalysis.change.handMore", cost: "replayAnalysis.change.handFewer" }],
  memory: [{ fact: "memory", gain: "replayAnalysis.change.memoryMore", cost: "replayAnalysis.change.memoryLess" }],
};
const GENERAL_CHANGES: Partial<Record<ReplayEvaluationFactor, Change>> = {
  board: { gain: "replayAnalysis.change.boardStronger", cost: "replayAnalysis.change.boardWeaker" },
  attack: { gain: "replayAnalysis.change.attackBetter", cost: "replayAnalysis.change.attackWorse" },
  defense: { gain: "replayAnalysis.change.defenseBetter", cost: "replayAnalysis.change.defenseWorse" },
  deck: { gain: "replayAnalysis.change.deckBetter", cost: "replayAnalysis.change.deckWorse" },
};

export function getReplayChoiceChanges({ explanation }: Params): ReplayChoiceChanges {
  const { chosen, reference, referenceIsBest, factors } = explanation;
  const direction = referenceIsBest ? 1 : -1;
  const changes: ReplayChoiceChanges = { gains: [], costs: [] };
  const add = (change: Change, amount: number) =>
    amount > 0 ? changes.gains.push(change.gain) : changes.costs.push(change.cost);

  for (const { factor, difference } of factors) {
    const counts = (COUNT_CHANGES[factor] ?? [])
      .map((change) => {
        const amount =
          reference.facts === undefined || chosen.facts === undefined
            ? 0
            : reference.facts[change.fact] - chosen.facts[change.fact];
        return { change, amount: change.lowerIsBetter ? -amount : amount };
      })
      .filter(({ amount }) => Math.abs(amount) >= MIN_AVERAGE_CHANGE);
    const general = GENERAL_CHANGES[factor];
    if (counts.length > 0) {
      counts.forEach(({ change, amount }) => add(change, amount * direction));
    } else if (general !== undefined) {
      add(general, difference * direction);
    }
  }
  return changes;
}
