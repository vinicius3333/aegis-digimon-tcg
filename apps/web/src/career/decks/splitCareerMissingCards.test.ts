import { expect, it } from "vitest";
import { splitCareerMissingCards } from "@/career/decks/splitCareerMissingCards";

it("splits the missing copies into cards to create and cards that are not available", () => {
  const missing = splitCareerMissingCards({
    cardIds: ["BT1-009", "BT1-009", "BT1-009", "BT1-010", "BT1-001", "BT5-010"],
    owned: { "BT1-009": 1 },
    craftable: new Set(["BT1-009", "BT1-001"]),
    format: "BT4",
  });
  expect(missing).toEqual({
    craftable: { "BT1-009": 2, "BT1-001": 1 },
    unavailable: { "BT1-010": 1, "BT5-010": 1 },
    hasRestrictions: false,
  });
});

it("never offers to create a copy that the format does not allow", () => {
  const missing = splitCareerMissingCards({
    cardIds: ["BT2-047", "BT2-047", "EX7-064", "EX2-007"],
    owned: { "BT2-047": 1, "EX2-007": 1 },
    craftable: new Set(["BT2-047", "EX7-064"]),
    format: "standard",
  });
  expect(missing).toEqual({ craftable: {}, unavailable: { "BT2-047": 1, "EX7-064": 1 }, hasRestrictions: false });
});

it("reports nothing for a list that the player owns", () => {
  const missing = splitCareerMissingCards({
    cardIds: ["BT1-009"],
    owned: { "BT1-009": 4 },
    craftable: new Set(),
    format: "BT4",
  });
  expect(missing).toEqual({ craftable: {}, unavailable: {}, hasRestrictions: false });
});
