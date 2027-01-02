import { expect, it } from "vitest";
import { cardSuspense } from "@/packOpening/scene/cardSuspense";
import { getCardFlashLevel } from "@/packOpening/scene/getCardFlashLevel";

it("flashes once, around the moment the held card starts to turn", () => {
  const { flashStart, flashSeconds, holdSeconds } = cardSuspense;
  expect(getCardFlashLevel(0)).toBe(0);
  expect(getCardFlashLevel(flashStart + flashSeconds / 2)).toBe(1);
  expect(getCardFlashLevel(holdSeconds)).toBeGreaterThan(0.9);
  expect(getCardFlashLevel(flashStart + flashSeconds + 0.1)).toBe(0);
});
