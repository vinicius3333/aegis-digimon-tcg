import { expect, it } from "vitest";
import { getHudScale } from "@/career/shell/getHudScale";

it.each([
  { width: 1280, height: 860, scale: 1 },
  { width: 1440, height: 900, scale: 1.13 },
  { width: 1728, height: 1000, scale: 1.35 },
  { width: 1920, height: 1080, scale: 1.46 },
  { width: 2560, height: 1440, scale: 1.6 },
  { width: 3840, height: 2160, scale: 1.6 },
])("grows to $scale at $width x $height", ({ width, height, scale }) => {
  expect(getHudScale({ width, height })).toBe(scale);
});

it.each([
  { width: 412, height: 915 },
  { width: 915, height: 412 },
  { width: 820, height: 1180 },
  { width: 2560, height: 700 },
])("stays at 1 at $width x $height", (size) => {
  expect(getHudScale(size)).toBe(1);
});
