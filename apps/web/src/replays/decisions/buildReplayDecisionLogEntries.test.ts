import { expect, it } from "vitest";
import type { MatchReplay } from "@aegis/shared/replays";
import type { Translate } from "@/i18n/translationTypes";
import { buildReplayDecisionLogEntries } from "@/replays/decisions/buildReplayDecisionLogEntries";

const t: Translate = (key, params) => (params ? `${key} ${JSON.stringify(params)}` : key);
const getCardName = (cardId: string) => `name:${cardId}`;

function replayWithHand(): MatchReplay {
  const state = (turnCount: number) => ({
    turnCount,
    turnSeat: 0,
    phase: "Main",
    players: [
      {
        hand: [
          { instanceId: "a", cardId: "BT1-010" },
          { instanceId: "b", cardId: "BT1-011" },
        ],
      },
      { hand: [] },
    ],
  });
  return {
    viewerSeat: 0,
    players: ["Ana", "Bia"],
    frames: [
      { atMs: 0, state: state(0), events: [{ kind: "matchStarted", firstSeat: 0, seq: 3 }] },
      {
        atMs: 1,
        state: state(1),
        events: [{ kind: "phaseChanged", phase: "main", turnSeat: 0, turnCount: 1, seq: 7 }],
        decisions: [
          { seat: 0, answer: { type: "mulligan", keep: true } },
          {
            request: { decisionId: "d", seat: 1, kind: "selectCards", promptText: "Choose 1 card" },
            response: { kind: "selectCards", instanceIds: ["b"] },
          },
        ],
      },
      { atMs: 2, state: state(1), events: [], decisions: [{ seat: 1, answer: { type: "declineBlock" } }] },
    ],
  } as unknown as MatchReplay;
}

it("groups decisions by frame, each before the events it caused", () => {
  const frames = buildReplayDecisionLogEntries({ replay: replayWithHand(), getCardName, t });
  const entries = frames[1]!;

  expect(frames.map((frame) => frame.length)).toEqual([0, 2, 1]);
  expect(entries[0]).toMatchObject({
    seq: 3.01,
    turnCount: 1,
    actorSeat: 0,
    kind: "you",
    cardIds: ["BT1-010", "BT1-011"],
    text: 'replay.decision.logLine {"name":"Ana","question":"overlay.openingHand","answer":"overlay.keep"}',
  });
  expect(entries[1]).toMatchObject({
    seq: 3.02,
    actorSeat: 1,
    kind: "opp",
    cardIds: ["BT1-011"],
    text: 'replay.decision.logLine {"name":"Bia","question":"Choose 1 card","answer":"name:BT1-011"}',
  });
});
