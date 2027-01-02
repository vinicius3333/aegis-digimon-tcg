import { expect, it } from "vitest";
import { breakBulletLines } from "@/game/breakBulletLines";

it("starts each printed bullet on its own line", () => {
  expect(breakBulletLines("Activate all instead.・Gain 1 memory. ・ Draw 1.")).toBe(
    "Activate all instead.\n・Gain 1 memory.\n・ Draw 1.",
  );
  expect(breakBulletLines("＜Delay＞ • You may play 1 card.")).toBe("＜Delay＞\n• You may play 1 card.");
});

it("keeps the dot inside translated names and existing line breaks", () => {
  const text = "「スカモン」・白・DP3000\n・ロイヤル・ナイツ";
  expect(breakBulletLines(text)).toBe(text);
});
