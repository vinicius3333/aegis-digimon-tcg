import { expect, it } from "vitest";
import { getCareerNewestRegularSet } from "@/career/decks/getCareerNewestRegularSet";

it("uses the newest regular set when a deck also holds newer promo and limited cards", () => {
  expect(getCareerNewestRegularSet({ cardIds: ["BT1-009", "P-251", "BT5-010", "LM-063"] })?.set).toBe("BT5");
});

it("knows no set for a deck with only promo and limited cards", () => {
  expect(getCareerNewestRegularSet({ cardIds: ["P-251", "LM-063"] })).toBeUndefined();
});
