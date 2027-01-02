import { expect, it } from "vitest";
import { getCountUpValue } from "@/career/result/getCountUpValue";

it("starts at zero, slows down and ends on the exact amount", () => {
  const values = [0, 200, 400, 600, 800, 900].map((elapsed) =>
    getCountUpValue({ target: 500, elapsed, duration: 800 }),
  );
  expect(values[0]).toBe(0);
  expect(values.at(-1)).toBe(500);
  expect(values.at(-2)).toBe(500);
  expect(values[1]).toBeGreaterThan(125);
  expect(values).toEqual([...values].sort((first, second) => first - second));
});

it("rolls from the previous amount, also down", () => {
  const values = [0, 400, 800].map((elapsed) => getCountUpValue({ from: 900, target: 400, elapsed, duration: 800 }));
  expect(values[0]).toBe(900);
  expect(values[1]).toBeLessThan(900);
  expect(values[1]).toBeGreaterThan(400);
  expect(values[2]).toBe(400);
});
