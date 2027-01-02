import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { describe, expect, it } from "vitest";
import { cityLots } from "@/career/city/places/cityLots";
import { cityScenes } from "@/career/city/stills/cityScenes";
import { cityStages } from "@/career/city/stills/cityStages";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { getCareerRegionTilePath } from "@/career/getCareerRegionTilePath";
import { getTallStillPath } from "@/career/getTallStillPath";
import { getThemedStillPath } from "@/career/getThemedStillPath";

const paths = [
  ...careerRegions.map(({ scene }) => scene),
  ...cityStages.map(({ name }) => getCityStillPath({ name })),
  ...cityLots.map(({ id }) => getCityStillPath({ name: id })),
  ...cityScenes.map((name) => getCityStillPath({ name })),
  ...(["arena", "shop", "lab", ...cityScenes] as const).map((name) =>
    getTallStillPath({ path: getCityStillPath({ name }) })!,
  ),
  ...careerRegions.map(({ scene }) => getTallStillPath({ path: scene })!),
];

describe("getThemedStillPath", () => {
  it("has one always dark picture of each kind for the Back Dimension", () => {
    const region = careerBackDimension[0]!;
    const scene = getCareerRegionScene({ region });
    for (const path of [scene, getTallStillPath({ path: scene })!, getCareerRegionTilePath({ region })]) {
      expect(getThemedStillPath({ path, isDark: true })).toBe(path);
      expect(existsSync(fileURLToPath(new URL(`../../public${path}`, import.meta.url)))).toBe(true);
    }
  });

  it.each(paths)("has a day and a night picture for %s", (path) => {
    const night = getThemedStillPath({ path, isDark: true });
    expect(getThemedStillPath({ path, isDark: false })).toBe(path);
    expect(night).not.toBe(path);
    for (const file of [path, night]) {
      expect(existsSync(fileURLToPath(new URL(`../../public${file}`, import.meta.url)))).toBe(true);
    }
  });
});
