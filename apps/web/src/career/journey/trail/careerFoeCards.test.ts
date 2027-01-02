import { getCardArts } from "@aegis/shared/cards/arts";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { describe, expect, it } from "vitest";
import { careerFoeArts } from "@/career/journey/trail/careerFoeArts";
import { careerFoeCards } from "@/career/journey/trail/careerFoeCards";

describe("careerFoeCards", () => {
  const foes = careerAreas.flatMap((region) => region.foes);

  it("gives every rival the official card that carries its name", () => {
    const cardNames = foes.map((foe) => getCardDefinition(careerFoeCards[foe.id] ?? "")?.nameEn.toLowerCase());
    expect(cardNames).toEqual(foes.map((foe) => foe.name.toLowerCase()));
  });

  it("shows an alternate printing only of the rival's own card", () => {
    for (const [foeId, artId] of Object.entries(careerFoeArts)) {
      expect(getCardArts(careerFoeCards[foeId] ?? "").map((art) => art.artId)).toContain(artId);
    }
  });

  it("lists no card for an unknown rival", () => {
    expect(Object.keys(careerFoeCards).sort()).toEqual(foes.map((foe) => foe.id).sort());
  });
});
