import { afterEach, expect, it, vi } from "vitest";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { findDirectionalTarget } from "@/game/input/findDirectionalTarget";

afterEach(() => {
  vi.restoreAllMocks();
});

function place(name: string, box: DOMRect) {
  const element = document.createElement("button");
  element.textContent = name;
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(box);
  return element;
}

it("reaches a wide button below a narrow one, even off its center", () => {
  const face = place("face", new DOMRect(0, 0, 80, 80));
  const wide = place("wide", new DOMRect(0, 100, 600, 50));
  const far = place("far", new DOMRect(0, 400, 80, 50));
  const next = findDirectionalTarget({ current: face, candidates: [far, wide], command: ArenaInputCommand.DOWN.value });
  expect(next).toBe(wide);
});

it("keeps to the row when moving sideways", () => {
  const current = place("current", new DOMRect(0, 0, 80, 80));
  const sameRow = place("same row", new DOMRect(200, 0, 80, 80));
  const nextRow = place("next row", new DOMRect(90, 100, 80, 80));
  const candidates = [nextRow, sameRow, current];
  expect(findDirectionalTarget({ current, candidates, command: ArenaInputCommand.RIGHT.value })).toBe(sameRow);
  expect(findDirectionalTarget({ current, candidates, command: ArenaInputCommand.LEFT.value })).toBeUndefined();
});

it("does not move down to a neighbor that only sits a little lower in the same row", () => {
  const current = place("current", new DOMRect(100, 0, 160, 280));
  const beside = place("beside", new DOMRect(250, 80, 120, 180));
  const below = place("below", new DOMRect(0, 400, 400, 50));
  const candidates = [current, beside, below];
  expect(findDirectionalTarget({ current, candidates, command: ArenaInputCommand.DOWN.value })).toBe(below);
  expect(findDirectionalTarget({ current, candidates, command: ArenaInputCommand.RIGHT.value })).toBe(beside);
});

it("prefers a far button in the same row over a near one in the row above", () => {
  const plus = place("plus", new DOMRect(470, 600, 46, 46));
  const above = place("above", new DOMRect(560, 400, 90, 100));
  const details = place("details", new DOMRect(980, 600, 90, 46));
  const candidates = [plus, above, details];
  expect(findDirectionalTarget({ current: plus, candidates, command: ArenaInputCommand.RIGHT.value })).toBe(details);
});

it("stays put at the end of a row instead of jumping to a far corner", () => {
  const last = place("last", new DOMRect(1000, 600, 300, 120));
  const corner = place("corner", new DOMRect(1290, 10, 50, 50));
  const candidates = [last, corner];
  expect(findDirectionalTarget({ current: last, candidates, command: ArenaInputCommand.RIGHT.value })).toBeUndefined();
  expect(findDirectionalTarget({ current: last, candidates, command: ArenaInputCommand.UP.value })).toBe(corner);
});
