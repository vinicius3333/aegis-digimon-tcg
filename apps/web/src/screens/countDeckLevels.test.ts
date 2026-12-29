import { expect, it } from "vitest";
import { countDeckLevels } from "@/screens/countDeckLevels";

it("counts the copies per level, and keeps empty levels in order", () => {
  const levels = countDeckLevels({ main: { "BT1-009": 4, "BT1-010": 2, "BT1-084": 1 } });
  expect(levels.map(({ level }) => level)).toEqual([...levels.map(({ level }) => level)].sort((a, b) => a - b));
  expect(levels.find(({ level }) => level === 3)?.count).toBe(6);
  expect(levels.find(({ level }) => level === 5)?.count).toBe(0);
});
