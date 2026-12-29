import { describe, expect, it } from "vitest";
import { firstOpeningStep } from "@/career/boosters/firstOpeningStep";
import { getNextOpeningStep } from "@/career/boosters/getNextOpeningStep";
import type { OpeningMove } from "@/career/boosters/OpeningMove";

const openOne: OpeningMove = { type: "open", count: 1, hasScene: true, isInstant: false };

function play(moves: readonly OpeningMove[]) {
  return moves.reduce((step, move) => getNextOpeningStep({ step, move, cardCount: 3 }), firstOpeningStep);
}

describe("getNextOpeningStep", () => {
  it("tears one pack, turns its cards one at a time, and ends on the summary", () => {
    expect(play([openOne]).phase).toBe("charging");
    expect(play([openOne, { type: "tear" }]).phase).toBe("burst");
    const firstCard = play([openOne, { type: "tear" }, { type: "advance" }]);
    expect(firstCard).toMatchObject({ phase: "revealing", revealed: 1 });
    const lastCard = play([openOne, { type: "advance" }, { type: "advance" }, { type: "advance" }]);
    expect(lastCard).toMatchObject({ phase: "revealing", revealed: 3 });
    expect(getNextOpeningStep({ step: lastCard, move: { type: "advance" }, cardCount: 3 }).phase).toBe("summary");
  });

  it("lets a tap cut the tearing short", () => {
    expect(play([openOne, { type: "advance" }])).toMatchObject({ phase: "revealing", revealed: 1 });
  });

  it("tears several packs in a row and sums them up together", () => {
    const openTwo: OpeningMove = { ...openOne, count: 2 };
    expect(play([openTwo, { type: "tear" }, { type: "advance" }])).toMatchObject({ phase: "charging", current: 1 });
    expect(play([openTwo, { type: "advance" }, { type: "tear" }, { type: "advance" }])).toMatchObject({
      phase: "summary",
      first: 0,
      count: 2,
    });
  });

  it("brings the next sealed pack after the summary", () => {
    expect(play([openOne, { type: "finish" }, { type: "continue" }])).toEqual({
      phase: "choosing",
      first: 1,
      count: 1,
      current: 1,
      revealed: 0,
    });
  });

  it("turns cards without the 3D stage, and skips straight to the summary when asked", () => {
    expect(play([{ ...openOne, hasScene: false }])).toMatchObject({ phase: "revealing", revealed: 1 });
    expect(play([{ ...openOne, isInstant: true }]).phase).toBe("summary");
    expect(play([{ ...openOne, hasScene: false, count: 3 }]).phase).toBe("summary");
  });

  it("ignores a second open and a late tear", () => {
    const revealing = play([openOne, { type: "advance" }]);
    expect(getNextOpeningStep({ step: revealing, move: openOne, cardCount: 3 })).toBe(revealing);
    expect(getNextOpeningStep({ step: revealing, move: { type: "tear" }, cardCount: 3 })).toBe(revealing);
  });
});
