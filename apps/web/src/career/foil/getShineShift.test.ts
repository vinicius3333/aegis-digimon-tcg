import { expect, it } from "vitest";
import { getShineShift } from "@/career/foil/getShineShift";

it("moves the shine with the pointer and stops at the card edges", () => {
  const box = { left: 100, width: 200 };
  expect(getShineShift({ x: 200, box })).toBe("0.0%");
  expect(getShineShift({ x: 300, box })).toBe("34.0%");
  expect(getShineShift({ x: -50, box })).toBe("-34.0%");
});
