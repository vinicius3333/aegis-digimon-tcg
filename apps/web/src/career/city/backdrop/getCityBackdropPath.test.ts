import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import { getCityBackdropPath } from "@/career/city/backdrop/getCityBackdropPath";
import { getCityLayers } from "@/career/city/backdrop/getCityLayers";

const moving = Object.values(CityBackdropPlace)
  .map(({ value }) => value)
  .filter((place) => place !== CityBackdropPlace.CALM.value)
  .flatMap((place) => [
    { place, isTall: false },
    { place, isTall: true },
  ]);

function isPublished(file: string): boolean {
  return existsSync(fileURLToPath(new URL(`../../../../public${file}`, import.meta.url)));
}

describe("getCityBackdropPath", () => {
  it("shows one always dark picture for the Back Dimension", () => {
    const place = CityBackdropPlace.BACK_DIMENSION.value;
    for (const isTall of [false, true]) {
      const file = getCityBackdropPath({ place, isTall, isDark: false });
      expect(getCityBackdropPath({ place, isTall, isDark: true })).toBe(file);
      expect(isPublished(file)).toBe(true);
    }
  });

  it.each([
    ...moving.filter(({ place }) => place !== CityBackdropPlace.BACK_DIMENSION.value),
    { place: CityBackdropPlace.CALM.value, isTall: false },
  ])("has a day and a night picture for $place, tall: $isTall", (picture) => {
    const [day, night] = [false, true].map((isDark) => getCityBackdropPath({ ...picture, isDark })) as [string, string];
    expect(night).not.toBe(day);
    expect([day, night].filter((file) => !isPublished(file))).toEqual([]);
  });

  it.each(moving)("has every part that moves in $place, tall: $isTall", ({ place, isTall }) => {
    const { layers, lights, skyHeight } = getCityLayers(place)![isTall ? "tall" : "wide"];
    const parts = [layers.length > 0 && "-moving", skyHeight > 0 && "-sky"].filter((part) => typeof part === "string");
    const files = [false, true].flatMap((isDark) =>
      parts.map((part) => getCityBackdropPath({ place, isTall, isDark }).replace(".webp", `${part}.webp`)),
    );
    expect(files.filter((file) => !isPublished(file))).toEqual([]);
    expect(layers.length + lights.length).toBeGreaterThanOrEqual(3);
  });
});
