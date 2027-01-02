import { expect, it } from "vitest";
import { getCareerStarterInset } from "@/career/start/getCareerStarterInset";

it("keeps the pedestals above the panel on a tall screen", () => {
  const inset = getCareerStarterInset({ screen: { width: 320, height: 568 }, panel: { width: 296, height: 193 } });
  expect(inset?.bottom).toBeGreaterThan(193);
  expect(inset?.right).toBeLessThan(20);
});

it("keeps the pedestals beside the panel on a phone on its side", () => {
  const inset = getCareerStarterInset({ screen: { width: 844, height: 390 }, panel: { width: 388, height: 193 } });
  expect(inset?.right).toBeGreaterThan(388);
  expect(inset?.bottom).toBeLessThan(20);
});

it("leaves the framing to the scene before the first measurement", () => {
  const empty = { width: 0, height: 0 };
  expect(getCareerStarterInset({ screen: empty, panel: empty })).toBeUndefined();
});
