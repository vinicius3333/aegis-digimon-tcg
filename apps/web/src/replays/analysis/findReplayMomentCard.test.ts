import { expect, it } from "vitest";
import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayTurnStats } from "@/replays/analysis/buildReplayAnalysis";
import { findReplayMomentCard } from "@/replays/analysis/findReplayMomentCard";

const frames = [
  [{ kind: "cardPlayed", seat: 1, cardId: "BT1-001" }],
  [{ kind: "cardPlayed", seat: 0, cardId: "BT1-010" }],
  [{ kind: "digivolved", seat: 0, cardId: "BT1-015" }],
  [{ kind: "attackDeclared", seat: 0, attackerCardId: "BT1-025" }],
  [{ kind: "cardPlayed", seat: 1, cardId: "BT1-002" }],
].map((events) => ({ events }));
const replay = { frames } as unknown as MatchReplay;
const createMoment = (changes: Partial<ReplayTurnStats>) =>
  ({ seat: 0, startIndex: 1, endIndex: 4, peakIndex: 4, ...changes }) as ReplayTurnStats;

it("shows the active player's last card up to the biggest change", () => {
  expect(findReplayMomentCard({ replay, moment: createMoment({}) })).toBe("BT1-025");
  expect(findReplayMomentCard({ replay, moment: createMoment({ peakIndex: 2 }) })).toBe("BT1-015");
});

it("uses the first card of the turn when the change came before it", () => {
  expect(findReplayMomentCard({ replay, moment: createMoment({ startIndex: 0, peakIndex: 0 }) })).toBe("BT1-010");
});

it("shows no card for a turn without one", () => {
  expect(findReplayMomentCard({ replay, moment: createMoment({ endIndex: 1, seat: 1 }) })).toBeUndefined();
});
