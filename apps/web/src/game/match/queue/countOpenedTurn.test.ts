import { expect, it } from "vitest";
import type { ServerEvent } from "@aegis/shared/protocol/events";
import { countOpenedTurn } from "@/game/match/queue/countOpenedTurn";

type PhaseEvent = Extract<ServerEvent, { kind: "phaseChanged" }>;

const ended: ServerEvent = { kind: "turnEnded", endingSeat: 0, nextSeat: 1, turnCount: 2 };
const buildPhase = (phase: string, turnCount: number) =>
  ({ kind: "phaseChanged", phase, turnSeat: 1, turnCount }) as PhaseEvent;

it.each([
  ["the engine's Active phase still carries the ended turn", [ended], buildPhase("Active", 2), [], 3],
  ["a manual table already counts the new turn", [ended], buildPhase("Active", 3), [], 3],
  ["the first turn has no ended turn", [], buildPhase("Active", 0), [], 0],
  ["a later end does not change an earlier phase", [], buildPhase("Main", 2), [ended], 2],
])("counts the turn a phase belongs to: %s", (_case, before, phase, after, expected) => {
  expect(countOpenedTurn({ phase, history: [...before, phase, ...after] })).toBe(expected);
});
