import type { DecisionRequest } from "@aegis/shared/protocol/events";
import type { Seat } from "@aegis/shared/schema/enums";
import type { ReplayAdvantagePoint, ReplayAnalysisDecision } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { buildReplayDecisionPoint } from "#api/replays/analysis/buildReplayDecisionPoint";
import { getReplayAdvantage } from "#api/replays/analysis/getReplayAdvantage";
import {
  prepareReplayDecisionEvaluation,
  type ReplayDecisionEvaluationJob,
} from "#api/replays/analysis/prepareReplayDecisionEvaluation";
import { runReplay } from "#api/replays/inputs/run";
import type { ReplayRecord } from "#api/replays/inputs/types";

type Params = { record: ReplayRecord; seat: Seat; candidateLimit: number };

export type CollectedReplayDecisions = {
  decisions: ReplayAnalysisDecision[];
  advantage: ReplayAdvantagePoint[];
  evaluations: Map<number, ReplayDecisionEvaluationJob>;
  diverged: boolean;
};

export async function collectReplayDecisions({
  record,
  seat,
  candidateLimit,
}: Params): Promise<CollectedReplayDecisions> {
  const decisions: ReplayAnalysisDecision[] = [];
  const advantage: ReplayAdvantagePoint[] = [];
  const evaluations = new Map<number, ReplayDecisionEvaluationJob>();
  const requests = new Map<string, DecisionRequest>();
  const run = await runReplay(record, {
    stopOnDivergence: true,
    onBatch: (state) => advantage.push({ stateVersion: state.stateVersion, value: getReplayAdvantage(state) }),
    onDecision: (request) => requests.set(request.decisionId, request),
    beforeInput: (input, inputIndex, engine) => {
      if (input.kind !== "intent" || input.ok !== true || input.seat !== seat) {
        return;
      }
      const build = buildReplayDecisionPoint({
        engine,
        seat,
        intent: input.intent,
        request: input.intent.type === "respondDecision" ? requests.get(input.intent.decisionId) : undefined,
        frameIndex: 0,
        inputIndex,
      });
      if (build === undefined) {
        return;
      }
      const { frameIndex: _, ...decision } = build.decision;
      decisions.push({ ...decision, stateVersion: engine.state.stateVersion });
      const evaluation = prepareReplayDecisionEvaluation({ engine, seat, build, candidateLimit });
      if (evaluation !== undefined) {
        evaluations.set(inputIndex, evaluation);
      }
    },
  });
  run.releaseCustomBuilds();
  return { decisions, advantage, evaluations, diverged: run.divergences.length > 0 };
}
