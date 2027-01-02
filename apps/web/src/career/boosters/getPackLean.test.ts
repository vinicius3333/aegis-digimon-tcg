import { expect, it } from "vitest";
import { getPackLean } from "@/career/boosters/getPackLean";

const box = { left: 100, top: 50, width: 200, height: 400 };

it("leans the pack toward the finger, at most sixteen degrees", () => {
  expect(getPackLean({ x: 200, y: 250, box })).toBe("rotateX(0.00deg) rotateY(0.00deg)");
  expect(getPackLean({ x: 300, y: 250, box })).toBe("rotateX(0.00deg) rotateY(16.00deg)");
  expect(getPackLean({ x: 900, y: -900, box })).toBe("rotateX(16.00deg) rotateY(16.00deg)");
});
