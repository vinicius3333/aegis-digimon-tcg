import { describe, expect, it } from "vitest";
import { allCards } from "#shared/cards/registry";
import { parseLinkCategories } from "#shared/cards/parseLinkCategories";
import { parseLinkCategory } from "#shared/cards/parseLinkCategory";
import { CardKind } from "#shared/schema/enums";

const TAMER = [CardKind.Tamer];
const EITHER = [CardKind.Digimon, CardKind.Tamer];

describe("link requirement with alternatives", () => {
  it("reads every official requirement as the single form it prints", () => {
    const requirements = [...new Set(allCards().flatMap(({ linkRequirement }) => linkRequirement ?? []))];
    expect(requirements.length).toBeGreaterThan(5);
    for (const requirement of requirements) {
      const single = parseLinkCategory(requirement);
      expect(parseLinkCategories(requirement)).toEqual(single && [single]);
    }
  });

  it("reads traits joined by a slash and a word in text joined by or", () => {
    expect(parseLinkCategories("[Link] [Tidefolk]/[Reefborn] trait or [Mournmon] in text: Cost 1")).toEqual([
      { tokens: ["Tidefolk"], match: "trait" },
      { tokens: ["Reefborn"], match: "trait" },
      { tokens: ["Mournmon"], match: "text" },
    ]);
  });

  it("reads a name or a level", () => {
    expect(parseLinkCategories("[Link] [Mournmon] or Lv.5 or higher: Cost 2")).toEqual([
      { tokens: ["Mournmon"], match: "name" },
      { minLevel: 5 },
    ]);
  });

  it.each([
    ["Tamer", [{ hostKinds: TAMER }]],
    ["Digimon or Tamer", [{ hostKinds: EITHER }]],
    ["[Tidefolk] trait Tamer", [{ tokens: ["Tidefolk"], match: "trait", hostKinds: TAMER }]],
    ["[Mira Voss] Tamer", [{ tokens: ["Mira Voss"], match: "name", hostKinds: TAMER }]],
    ["[Tidefolk] trait Digimon or Tamer", [{ tokens: ["Tidefolk"], match: "trait", hostKinds: EITHER }]],
    [
      "Tamer with the [Tidefolk]/[Reefborn] trait or [Mournmon] in its text",
      [
        { tokens: ["Tidefolk"], match: "trait", hostKinds: TAMER },
        { tokens: ["Reefborn"], match: "trait", hostKinds: TAMER },
        { tokens: ["Mournmon"], match: "text", hostKinds: TAMER },
      ],
    ],
    ["[Tidefolk] trait or Tamer", [{ tokens: ["Tidefolk"], match: "trait" }, { hostKinds: TAMER }]],
    ["Lv.4 or higher Digimon", [{ minLevel: 4, hostKinds: [CardKind.Digimon] }]],
    ["[Tamer] trait", [{ tokens: ["Tamer"], match: "trait" }]],
  ])("reads the kinds of card that %s accepts", (requirement, categories) => {
    expect(parseLinkCategories(`[Link] ${requirement}: Cost 1`)).toEqual(categories);
  });

  it.each([
    "[Link] [Tidefolk] trait or anything: Cost 1",
    "[Link] Tidefolk/[Reefborn] trait: Cost 1",
    "[Link] Lv.4 or higher Tamer: Cost 1",
    "[Link] Tamer with the [Tidefolk] or [Reefborn] trait: Cost 1",
    "[Link] Tamer with: Cost 1",
    "-",
  ])("refuses %s", (requirement) => {
    expect(parseLinkCategories(requirement)).toBeUndefined();
  });
});
