import { expect, it } from "vitest";
import { getPixelCell } from "@/career/journey/trail/scene/getPixelCell";

it("draws every device pixel on a phone and halves the grid on a large dense screen", () => {
  expect(getPixelCell({ width: 824, height: 1830 })).toBe(1);
  expect(getPixelCell({ width: 1280, height: 860 })).toBe(1);
  expect(getPixelCell({ width: 2560, height: 1720 })).toBe(2);
});
