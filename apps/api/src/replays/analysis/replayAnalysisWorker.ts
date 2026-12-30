import { parentPort } from "node:worker_threads";
import { ReplayAnalysisFailure } from "@aegis/shared/replays/analysis/ReplayAnalysisFailure";
import type { ReplayAnalysisDecision } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { yieldCpuToRoomThread } from "#api/bot/search/yieldCpuToRoomThread";
import type { CollectedReplayDecisions } from "#api/replays/analysis/collectReplayDecisions";
import { REPLAY_ANALYSIS_LIMITS } from "#api/replays/analysis/REPLAY_ANALYSIS_LIMITS";
import type {
  ReplayAnalysisWorkerMessage,
  ReplayAnalysisWorkerRequest,
} from "#api/replays/analysis/ReplayAnalysisWorkerMessage";
import type { ReplayRecord } from "#api/replays/inputs/types";

yieldCpuToRoomThread();
console.log = console.info = console.debug = console.warn = () => {};
await import("#api/cards/index");
const { defaultBotProgram } = await import("#api/bot/defaultBotProgram");
const { collectReplayDecisions } = await import("#api/replays/analysis/collectReplayDecisions");
const { evaluateReplayDecision } = await import("#api/replays/analysis/evaluateReplayDecision");
const { extractReplayFromMatchLog } = await import("#api/replays/inputs/extractReplayFromMatchLog");

if (parentPort === null) {
  throw new Error("Replay analysis worker requires a parent port");
}
const port = parentPort;
const send = (message: ReplayAnalysisWorkerMessage) => port.postMessage(message);

type PrepareRequest = Extract<ReplayAnalysisWorkerRequest, { type: "prepare" }>;
type RateRequest = Extract<ReplayAnalysisWorkerRequest, { type: "rate" }>;

let current: { replayId: string; record: ReplayRecord; collected: CollectedReplayDecisions } | undefined;

async function prepareReplay({ replayId, matchLogId, logDirectory, seat }: PrepareRequest): Promise<void> {
  current = undefined;
  const record = await extractReplayFromMatchLog({ logDirectory, matchId: matchLogId });
  const collected = await collectReplayDecisions({
    record,
    seat,
    candidateLimit: REPLAY_ANALYSIS_LIMITS.candidateLimit,
  });
  if (collected.diverged) {
    send({ type: "failed", replayId, failure: ReplayAnalysisFailure.RULES_CHANGED.value });
    return;
  }
  current = { replayId, record, collected };
  send({
    type: "prepared",
    replayId,
    result: { decisions: collected.decisions, advantage: collected.advantage },
    ratable: [...collected.evaluations.keys()],
  });
}

async function rateDecision({ replayId, inputIndex }: RateRequest): Promise<void> {
  const decision = current?.collected.decisions.find((entry) => entry.inputIndex === inputIndex);
  const job = current?.collected.evaluations.get(inputIndex);
  if (current?.replayId !== replayId || decision === undefined || job === undefined) {
    throw new Error(`Decision ${inputIndex} is not ready to be rated`);
  }
  const { record } = current;
  const { stateVersion, ...point } = decision;
  const evaluation = await evaluateReplayDecision({
    job,
    decision: { ...point, frameIndex: 0 },
    program: defaultBotProgram({ deck: record.seats[job.seat].deck }).program,
    ...(record.randomKey === undefined ? {} : { randomKey: record.randomKey }),
    seed: (record.seed + inputIndex * 2654435761) >>> 0,
    calibrate: false,
    maxDurationMs: REPLAY_ANALYSIS_LIMITS.maxDecisionMs,
  });
  const { frameIndex: _, ...rated } = evaluation.decision;
  const result: ReplayAnalysisDecision = { ...rated, stateVersion };
  send({ type: "rated", replayId, decision: result });
}

port.on("message", (request: ReplayAnalysisWorkerRequest) => {
  const work = request.type === "prepare" ? prepareReplay(request) : rateDecision(request);
  void work.catch((error: unknown) =>
    send({
      type: "failed",
      replayId: request.replayId,
      failure: ReplayAnalysisFailure.UNREADABLE.value,
      error: error instanceof Error ? error.message : String(error),
    }),
  );
});

send({ type: "ready" });
