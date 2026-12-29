import { expect, it } from "vitest";
import { formatCareerElapsed } from "@/career/league/formatCareerElapsed";

it.each([
  [0, "0:00"],
  [9, "0:09"],
  [75, "1:15"],
  [600, "10:00"],
])("shows %i seconds as %s", (seconds, text) => {
  expect(formatCareerElapsed(seconds)).toBe(text);
});
