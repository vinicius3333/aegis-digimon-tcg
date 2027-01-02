// @vitest-environment jsdom
import type { GameState, ServerEvent } from "@aegis/shared";
import { countTurnsToGiantWave } from "@aegis/shared/roguelike/countTurnsToGiantWave";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TIMINGS } from "@/game/timings";
import { useMatchCues, type MatchCueAnchors } from "@/game/useMatchCues";
import { recordSnapshot } from "@/net/presentedState";
import { singleServerBatch } from "@/net/serverBatches";

vi.mock("@/design/sound", () => ({ playSound: vi.fn<(kind: string) => void>() }));

const empty = { current: null };
const anchors: MatchCueAnchors = {
  board: empty,
  permanentCenter: () => undefined,
  yourDeck: empty,
  oppDeck: empty,
  yourHandDock: empty,
  oppHandStrip: empty,
  yourSecurity: empty,
  oppSecurity: empty,
};

const turnStart: { event: ServerEvent; turnCount: number; phase: string }[] = [
  { event: { kind: "turnEnded", endingSeat: 0, nextSeat: 1, turnCount: 2 }, turnCount: 2, phase: "Main" },
  { event: { kind: "phaseChanged", phase: "Active", turnSeat: 1, turnCount: 2 }, turnCount: 2, phase: "Active" },
  { event: { kind: "perkTriggered", seat: 1, perk: "giant-wave" }, turnCount: 3, phase: "Active" },
  { event: { kind: "phaseChanged", phase: "Draw", turnSeat: 1, turnCount: 3 }, turnCount: 3, phase: "Draw" },
];

function buildBoard({
  version,
  turnSeat,
  turnCount,
  phase,
}: Record<"version" | "turnSeat" | "turnCount", number> & { phase: string }) {
  const players = [0, 1].map((seat) => ({
    seat,
    battleArea: [],
    trash: [],
    hand: [],
    security: [],
    handCount: 5,
    deckCount: 40,
    securityCount: 5,
  }));
  return { stateVersion: version, turnSeat, turnCount, phase, memory: 0, players } as unknown as GameState;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("shows the wave's own turn number with the wave and after it", async () => {
  const arrivals = [turnStart.length];
  const start = buildBoard({ version: 1, turnSeat: 0, turnCount: 2, phase: "Main" });
  const boards = turnStart.map(({ turnCount, phase }, index) =>
    buildBoard({ version: index + 2, turnSeat: 1, turnCount, phase }),
  );
  const batches = turnStart.map(({ event }, index) => singleServerBatch([event], index + 2));
  const snapshots = [start, ...boards].reduce(recordSnapshot, []);
  const buildProps = (shown: number) => ({
    batches: batches.slice(0, shown),
    state: boards[shown - 1] ?? start,
    snapshots: snapshots.slice(0, shown + 1),
  });
  const onActionRejected = vi.fn<(reason: string) => void>();
  const { result, rerender } = renderHook(
    (feed: ReturnType<typeof buildProps>) =>
      useMatchCues({
        ...feed,
        narrationLimit: 3,
        viewerSeat: 0,
        mulliganOpen: false,
        decisionPending: false,
        anchors,
        onActionRejected,
      }),
    { initialProps: buildProps(0) },
  );
  await act(() => vi.advanceTimersByTimeAsync(0));
  for (const shown of arrivals) {
    rerender(buildProps(shown));
    await act(() => vi.advanceTimersByTimeAsync(0));
  }
  const readTurns = () => countTurnsToGiantWave(result.current.displayedTurn?.count ?? 0);
  expect([result.current.perkCue, readTurns()]).toEqual([undefined, 1]);
  for (let waited = 0; !result.current.perkCue && waited < 10_000; waited += 16) {
    await act(() => vi.advanceTimersByTimeAsync(16));
  }
  expect([result.current.perkCue?.event.kind, readTurns()]).toEqual(["perkTriggered", 0]);
  await act(() => vi.advanceTimersByTimeAsync(TIMINGS.anomalyScene));
  expect([result.current.perkCue, readTurns()]).toEqual([undefined, 0]);
});
