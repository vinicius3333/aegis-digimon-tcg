import { getCardDefinition } from "@aegis/shared/cards/registry";
import { describe, expect, it } from "vitest";
import { CareerPackSort } from "@/career/boosters/CareerPackSort";
import { listCareerPulls } from "@/career/boosters/listCareerPulls";
import { sortCareerPackCards } from "@/career/boosters/sortCareerPackCards";

const [common, second, superRare] = ["BT1-009", "BT1-011", "BT1-084"].map((id) => getCardDefinition(id)!);
const alternate = { ...common!, artId: "BT1-009_P9" };

function list(newPrintingIds: ReadonlySet<string>) {
  return listCareerPulls({
    lots: [
      {
        productId: "BT-01",
        packs: [
          [common!, second!, superRare!],
          [common!, alternate],
        ],
      },
    ],
    newPrintingIds,
  });
}

describe("listCareerPulls", () => {
  it("counts repeated printings together and keeps an alternate art apart", () => {
    expect(list(new Set(["BT1-009_P9"])).map(({ copies, isNew, isAlternate }) => [copies, isNew, isAlternate])).toEqual(
      [
        [2, false, false],
        [1, false, false],
        [1, false, false],
        [1, true, true],
      ],
    );
  });

  it("orders the alternate art first, then by rarity, with new cards ahead of the rest", () => {
    const cards = sortCareerPackCards({
      cards: list(new Set(["BT1-011"])),
      order: CareerPackSort.RARITY.value,
      locale: "en",
      getCardName: (id) => id,
    });
    expect(cards.map(({ artId, cardId }) => artId ?? cardId)).toEqual(["BT1-009_P9", "BT1-084", "BT1-011", "BT1-009"]);
  });
});
