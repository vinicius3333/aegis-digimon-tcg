import { gunzipSync } from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import type { MatchReplay } from "@aegis/shared/replays";
import { decodeReplayFrames } from "@aegis/shared/replays/decodeReplayFrames";
import { ReplayDecisionAction } from "@aegis/shared/replays/analysis/ReplayDecisionAction";
import type { ReplayDecisionPoint } from "@aegis/shared/replays/analysis/ReplayDecisionPoint";
import { isReplayChoiceToReview } from "@aegis/shared/replays/analysis/isReplayChoiceToReview";
import { defaultBotProgram } from "#api/bot/defaultBotProgram";
import type { HeuristicProgram } from "#api/bot/evolution/heuristic";
import { informationKey } from "#api/bot/evolution/mcts";
import { runReplayContinuation } from "#api/bot/evolution/runReplayContinuation";
import { createEvaluationPolicy } from "#api/bot/policy";
import { DEFAULT_BOT_PROFILE } from "#api/bot/profiles";
import { collectReplayDecisions, type CollectedReplayDecisions } from "#api/replays/analysis/collectReplayDecisions";
import { createReplayLineRecorder } from "#api/replays/analysis/createReplayLineRecorder";
import { evaluateReplayDecision } from "#api/replays/analysis/evaluateReplayDecision";
import { extractReplay } from "#api/replays/inputs/extract";
import { recordRoomMatch } from "#api/replays/inputs/roomMatch.fixture";

let collected: CollectedReplayDecisions;
let randomKey: string | undefined;
let program: HeuristicProgram;

beforeAll(async () => {
  const recorded = await recordRoomMatch({ seed: 20260914 });
  const record = extractReplay(recorded.lines, recorded.matchId);
  collected = await collectReplayDecisions({ record, seat: 0, candidateLimit: 6 });
  randomKey = record.randomKey;
  program = defaultBotProgram({ deck: record.seats[0].deck }).program;
}, 120_000);

function open(file: string): MatchReplay {
  const replay = JSON.parse(gunzipSync(Buffer.from(file, "base64")).toString("utf8")) as MatchReplay;
  return { ...replay, frames: decodeReplayFrames(replay.frames) };
}

function playOut(observe?: Parameters<typeof runReplayContinuation>[0]["observe"]) {
  const job = [...collected.evaluations.values()][0]!;
  return runReplayContinuation({
    engineSnapshot: job.snapshot,
    randomKey,
    seat: job.seat,
    expectedInformation: informationKey(job.root),
    sampleSeed: 42,
    program,
    rolloutPolicy: createEvaluationPolicy({ profile: DEFAULT_BOT_PROFILE, seed: 42 }),
    rootWindow: job.root,
    choose: () => 1,
    rolloutTurns: 1,
    observe,
  });
}

describe("createReplayLineRecorder", () => {
  it("records a playout without changing it and never shows the opponent's sampled hand", async () => {
    let recorder: ReturnType<typeof createReplayLineRecorder> | undefined;
    const plain = await playOut();
    const recorded = await playOut((engine) => {
      recorder = createReplayLineRecorder({ engine, seat: 0 });
      return recorder.onEvent;
    });
    const { reward, reason, turn, failures } = plain;
    expect(recorded).toMatchObject({ reward, reason, turn, failures });

    const [inputIndex] = [...collected.evaluations.keys()];
    const { stateVersion } = collected.decisions.find((decision) => decision.inputIndex === inputIndex)!;
    const line = open(recorder!.getFile()!);
    expect(line.frames.length).toBeGreaterThan(2);
    expect(line.frames.map((frame) => frame.state.stateVersion)).toEqual(
      line.frames.map((_, index) => stateVersion + index),
    );
    expect(line.frames[0]!.events).toEqual([]);
    expect(line.frames.slice(1).every((frame) => frame.events.length > 0)).toBe(true);
    expect(line.visibleHandSeats).toEqual([0]);
    expect(line.frames.every(({ state }) => state.players[1]!.hand.length === 0)).toBe(true);
    expect(line.frames[0]!.state.players[1]!.handCount).toBeGreaterThan(0);
    expect(line.frames[0]!.state.players[0]!.hand.length).toBeGreaterThan(0);
    expect(line.winnerSeat).toBe(-1);
  }, 60_000);
});

async function evaluate({ inputIndex, chosen }: { inputIndex: number; chosen?: number }) {
  const { stateVersion: _, ...point } = collected.decisions.find((entry) => entry.inputIndex === inputIndex)!;
  const { decision } = await evaluateReplayDecision({
    job: collected.evaluations.get(inputIndex)!,
    decision: { ...point, frameIndex: 0, ...(chosen === undefined ? {} : { chosen: [chosen] }) },
    program,
    randomKey,
    seed: inputIndex,
    calibrate: false,
  });
  return decision;
}

function findPassOption(inputIndex: number): number | undefined {
  const { options } = collected.decisions.find((entry) => entry.inputIndex === inputIndex)!;
  return collected.evaluations
    .get(inputIndex)!
    .optionByCandidate.find((option) => options[option]!.action === ReplayDecisionAction.END_PHASE.value);
}

describe("evaluateReplayDecision", () => {
  it("records the better option only when the player's choice is one to review", async () => {
    const inputs = [...collected.evaluations.keys()];
    const played = await evaluate({ inputIndex: inputs[0]! });
    expect(isReplayChoiceToReview(played)).toBe(false);
    expect(played.bestLine).toBeUndefined();

    let passed: ReplayDecisionPoint | undefined;
    for (const inputIndex of inputs) {
      const chosen = findPassOption(inputIndex);
      passed = chosen === undefined ? undefined : await evaluate({ inputIndex, chosen });
      if (passed !== undefined && isReplayChoiceToReview(passed)) {
        break;
      }
    }
    expect(isReplayChoiceToReview(passed!)).toBe(true);
    const { cardId } = passed!.options[passed!.bestOption!]!;
    const firstEvents = open(passed!.bestLine!)
      .frames.slice(0, 3)
      .flatMap((frame) => frame.events);
    expect(cardId).toBeDefined();
    expect(JSON.stringify(firstEvents)).toContain(`"${cardId}"`);
  }, 120_000);
});
