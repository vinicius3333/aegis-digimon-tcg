import { careerAreas } from "@aegis/shared/career/careerAreas";
import { describe, expect, it } from "vitest";
import { getCareerMatchMusic } from "@/career/getCareerMatchMusic";

const foes = careerAreas.flatMap((region) => region.foes);

describe("the music of a Career match", () => {
  it("gives every Journey boss the orchestra and every other opponent the remix", () => {
    expect(foes.some(({ boss }) => boss)).toBe(true);
    for (const { id, boss } of foes) {
      expect(getCareerMatchMusic({ deckId: "deck", foeId: id })).toBe(boss ? "boss" : "battle");
    }
  });

  it("gives friend and ranked games the remix", () => {
    expect(getCareerMatchMusic({ deckId: "deck", isFriendGame: true })).toBe("battle");
    expect(getCareerMatchMusic({ deckId: "deck" })).toBe("battle");
  });
});
