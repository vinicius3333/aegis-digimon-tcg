import { describe, expect, it } from "vitest";
import { careerAreas } from "#shared/career/careerAreas";
import { canPlayCareerFoe } from "#shared/career/canPlayCareerFoe";
import { careerBackDimension } from "#shared/career/careerBackDimension";
import { careerRegions } from "#shared/career/careerRegions";
import { CareerService } from "#shared/career/CareerService";
import { careerStartingProducts } from "#shared/career/careerStartingProducts";
import { countRivalsBeforeBoss } from "#shared/career/countRivalsBeforeBoss";
import { getCareerFoeAccess } from "#shared/career/getCareerFoeAccess";
import { getCareerOpenProducts } from "#shared/career/getCareerOpenProducts";
import { isCareerServiceOpen } from "#shared/career/isCareerServiceOpen";
import { findBoosterProduct } from "#shared/packOpening/findBoosterProduct";
import { findPerk } from "#shared/roguelike/findPerk";
import { PerkKind } from "#shared/roguelike/PerkKind";
import { formatBanlistDate, type HistoricalDeckSet } from "#shared/deckFormat";

const forest = careerRegions[0]!;
const forestFoes = forest.foes.map((foe) => foe.id);

describe("career journey", () => {
  it("gives every region one final boss and unique foes", () => {
    const foeIds = careerAreas.flatMap((region) => region.foes.map((foe) => foe.id));
    expect(new Set(foeIds).size).toBe(foeIds.length);
    for (const region of careerAreas) {
      expect(region.foes.filter((foe) => foe.boss)).toEqual([region.foes.at(-1)]);
    }
  });

  it("gives every boss, and only bosses, a rule of their own", () => {
    for (const foe of careerAreas.flatMap((region) => region.foes)) {
      expect(findPerk(foe.anomaly)?.kind).toBe(foe.boss ? PerkKind.ANOMALY.value : undefined);
    }
  });

  it("gives every rival after the first region a perk of their own", () => {
    for (const region of careerAreas) {
      const kinds = region.foes.map((foe) => findPerk(foe.perk)?.kind);
      expect(new Set(kinds)).toEqual(new Set([region === forest ? undefined : PerkKind.MAIN.value]));
    }
  });

  it("sells every product once and only opens products from the catalog", () => {
    const products = [...careerStartingProducts, ...careerAreas.flatMap((region) => region.opens)];
    expect(new Set(products).size).toBe(products.length);
    expect(products.filter((product) => !findBoosterProduct(product))).toEqual([]);
  });

  it("never asks a player to fight with sets newer than the region", () => {
    for (const region of careerAreas.slice(1)) {
      const required = careerAreas.find((entry) => entry.id === region.requires)!;
      expect(formatBanlistDate(region.format) >= formatBanlistDate(required.format)).toBe(true);
    }
  });

  it("opens the boss after one win and the next region after the boss", () => {
    expect(getCareerFoeAccess({ foeId: "agumon", victories: [] })).toBe("open");
    expect(getCareerFoeAccess({ foeId: "greymon", victories: [] })).toBe("boss-locked");
    expect(getCareerFoeAccess({ foeId: "greymon", victories: ["kunemon"] })).toBe("open");
    expect(getCareerFoeAccess({ foeId: "greymon", victories: ["agumon", "palmon", "kunemon"] })).toBe("open");
    expect(getCareerFoeAccess({ foeId: "drimogemon", victories: ["agumon", "palmon", "kunemon"] })).toBe(
      "region-locked",
    );
    expect(getCareerFoeAccess({ foeId: "drimogemon", victories: ["kunemon", "greymon"] })).toBe("open");
    expect(getCareerFoeAccess({ foeId: "drimogemon", victories: forestFoes })).toBe("open");
    expect(getCareerFoeAccess({ foeId: "unknown", victories: forestFoes })).toBe("region-locked");
  });

  it("lets the player fight a beaten rival again right away", () => {
    expect(getCareerFoeAccess({ foeId: "agumon", victories: ["agumon"] })).toBe("rematch");
    expect(getCareerFoeAccess({ foeId: "agumon", victories: forestFoes })).toBe("rematch");
  });

  it("allows only unlocked fights and rematches", () => {
    expect(canPlayCareerFoe(getCareerFoeAccess({ foeId: "agumon", victories: [] }))).toBe(true);
    expect(canPlayCareerFoe(getCareerFoeAccess({ foeId: "agumon", victories: ["agumon"] }))).toBe(true);
    expect(canPlayCareerFoe(getCareerFoeAccess({ foeId: "agumon", victories: forestFoes }))).toBe(true);
    expect(canPlayCareerFoe(getCareerFoeAccess({ foeId: "greymon", victories: [] }))).toBe(false);
    expect(canPlayCareerFoe(getCareerFoeAccess({ foeId: "drimogemon", victories: [] }))).toBe(false);
  });

  it("counts the rivals still to beat before each boss", () => {
    expect(countRivalsBeforeBoss({ region: forest, victories: [] })).toBe(1);
    expect(countRivalsBeforeBoss({ region: forest, victories: ["palmon"] })).toBe(0);
    expect(countRivalsBeforeBoss({ region: forest, victories: forestFoes })).toBe(0);
    expect(countRivalsBeforeBoss({ region: careerBackDimension[0]!, victories: [] })).toBe(0);
  });

  it("adds the region sets to the shop once its boss is beaten", () => {
    expect(getCareerOpenProducts({ victories: ["agumon", "palmon", "kunemon"] })).toEqual(careerStartingProducts);
    expect(getCareerOpenProducts({ victories: ["agumon", "palmon", "greymon"] })).toEqual([
      ...careerStartingProducts,
      "BT6",
      "EX1",
    ]);
  });

  it("opens a service with its keeper or, when the keeper was skipped, with the region boss", () => {
    const service = CareerService.LAB.value;
    const arrived = [...forestFoes, "meramon", "tyrannomon"];
    expect(isCareerServiceOpen({ service, victories: arrived })).toBe(false);
    expect(isCareerServiceOpen({ service, victories: [...arrived, "drimogemon"] })).toBe(true);
    expect(isCareerServiceOpen({ service, victories: [...arrived, "meteormon"] })).toBe(true);
  });

  it("opens one boss of the Back Dimension at a time, each with sets the next fight allows", () => {
    const victories = careerRegions.flatMap((region) => region.foes.map((foe) => foe.id));
    for (const [index, stage] of careerBackDimension.entries()) {
      const boss = stage.foes[0]!.id;
      const later = careerBackDimension.slice(index + 1);
      const tooNew = stage.opens.filter((productId) =>
        later.some(({ format }) => formatBanlistDate(productId as HistoricalDeckSet) > formatBanlistDate(format)),
      );
      expect(getCareerFoeAccess({ foeId: boss, victories })).toBe("open");
      expect(later.map(({ foes }) => getCareerFoeAccess({ foeId: foes[0]!.id, victories }))).toEqual(
        later.map(() => "region-locked"),
      );
      expect(tooNew).toEqual([]);
      expect(getCareerOpenProducts({ victories })).not.toContain(stage.opens[0]);
      victories.push(boss);
      expect(getCareerOpenProducts({ victories })).toContain(stage.opens[0]);
    }
  });
});
