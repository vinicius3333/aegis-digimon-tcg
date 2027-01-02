import { expect, it } from "vitest";
import { getCareerAvatarColor } from "@/career/getCareerAvatarColor";

it("keeps one color per account and spreads accounts over the colors", () => {
  const keys = Array.from({ length: 60 }, (_, index) => `account-${index}`);
  const colors = keys.map((accountKey) => getCareerAvatarColor({ accountKey }));
  expect(keys.map((accountKey) => getCareerAvatarColor({ accountKey }))).toEqual(colors);
  expect(new Set(colors).size).toBe(4);
});

it("distinguishes initials when the name hashes share their low bits", () => {
  const colors = ["Sora", "Yamato", "Takeru"].map((accountKey) => getCareerAvatarColor({ accountKey }));
  expect(new Set(colors).size).toBe(3);
});
