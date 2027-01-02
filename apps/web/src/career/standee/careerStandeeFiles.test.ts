import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { describe, expect, it } from "vitest";
import { careerShopkeeper } from "@/career/careerShopkeeper";
import { findStandeeShape } from "@/career/standee/findStandeeShape";
import { getCareerCharmPath } from "@/career/standee/getCareerCharmPath";
import { getCareerStandeePath } from "@/career/standee/getCareerStandeePath";
import { lockedStandee } from "@/career/standee/lockedStandee";

const publicDirectory = join(dirname(fileURLToPath(import.meta.url)), "../../../public");
const names = [
  careerShopkeeper.name,
  ...careerAreas.flatMap((region) => region.foes.map((foe) => foe.name)),
  ...Object.values(CareerStarter).map(({ digimon }) => digimon),
];
const isMissing = (path: string) => !existsSync(join(publicDirectory, path));

describe("career standee files", () => {
  it("ships a charm for the shopkeeper, every rival, every starter and a locked rival", () => {
    expect([...names, lockedStandee].map(getCareerCharmPath).filter(isMissing)).toEqual([]);
  });

  it("ships a standee texture and outline for the same faces and for a locked rival", () => {
    const standees = [...names, lockedStandee];
    expect(standees.map(getCareerStandeePath).filter(isMissing)).toEqual([]);
    expect(standees.filter((name) => !findStandeeShape(name))).toEqual([]);
  });
});
