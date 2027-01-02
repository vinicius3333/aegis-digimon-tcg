import type { ColorName } from "@/design/theme";

const legibleColors: readonly [ColorName, ...ColorName[]] = ["Red", "Blue", "Purple", "Black"];

type Params = { accountKey: string };

export function getCareerAvatarColor({ accountKey }: Params): ColorName {
  const sum = [...accountKey].reduce((total, letter) => (total * 31 + letter.codePointAt(0)!) % 1_000_003, 7);
  return legibleColors[(sum ^ (sum >>> 16)) % legibleColors.length] ?? legibleColors[0];
}
