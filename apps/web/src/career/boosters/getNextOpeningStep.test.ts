import { describe, expect, it } from "vitest";
import { firstOpeningStep } from "@/career/boosters/firstOpeningStep";
import { getNextOpeningStep } from "@/career/boosters/getNextOpeningStep";
import type { OpeningMove } from "@/career/boosters/OpeningMove";

const open: OpeningMove = { type: "open", hasScene: true, isInstant: false };
const advance: OpeningMove = { type: "advance" };

type PlayParams = { moves: readonly OpeningMove[]; revealCounts?: readonly number[] };

function play({ moves, revealCounts = [3] }: PlayParams) {
  return moves.reduce((step, move) => getNextOpeningStep({ step, move, revealCounts }), firstOpeningStep);
}

describe("getNextOpeningStep", () => {
  it("tears one pack, turns its cards one at a time, and ends on the results", () => {
    expect(play({ moves: [open] }).phase).toBe("charging");
    expect(play({ moves: [open, { type: "tear" }] }).phase).toBe("burst");
    expect(play({ moves: [open, { type: "tear" }, advance] })).toMatchObject({ phase: "revealing", revealed: 1 });
    expect(play({ moves: [open, advance, advance, advance] })).toMatchObject({ phase: "revealing", revealed: 3 });
    expect(play({ moves: [open, advance, advance, advance, advance] }).phase).toBe("summary");
  });

  it("goes through the sets in a row and shows the best cards of each", () => {
    const revealCounts = [1, 2];
    expect(play({ revealCounts, moves: [open, advance, advance] })).toMatchObject({ phase: "charging", current: 1 });
    expect(play({ revealCounts, moves: [open, advance, advance, advance, advance] })).toMatchObject({
      phase: "revealing",
      current: 1,
      revealed: 2,
    });
  });

  it("passes over a set with nothing special to show", () => {
    expect(play({ revealCounts: [0, 1], moves: [open, advance] })).toMatchObject({ phase: "charging", current: 1 });
    expect(play({ revealCounts: [0], moves: [open, advance] }).phase).toBe("summary");
    expect(play({ revealCounts: [0, 2], moves: [{ ...open, hasScene: false }] })).toMatchObject({
      phase: "revealing",
      current: 1,
      revealed: 1,
    });
  });

  it("turns cards without the 3D stage, and skips straight to the results when asked", () => {
    expect(play({ moves: [{ ...open, hasScene: false }] })).toMatchObject({ phase: "revealing", revealed: 1 });
    expect(play({ moves: [{ ...open, isInstant: true }] }).phase).toBe("summary");
    expect(play({ moves: [open, { type: "finish" }] }).phase).toBe("summary");
  });

  it("starts over for the next opening", () => {
    expect(play({ moves: [open, { type: "finish" }, { type: "restart" }] })).toBe(firstOpeningStep);
  });

  it("ignores a second open and a late tear", () => {
    const step = play({ moves: [open, advance] });
    expect(getNextOpeningStep({ step, move: open, revealCounts: [3] })).toBe(step);
    expect(getNextOpeningStep({ step, move: { type: "tear" }, revealCounts: [3] })).toBe(step);
  });
});
