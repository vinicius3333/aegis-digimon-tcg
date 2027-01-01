import { expect, it } from "vitest";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { listResultCues } from "@/career/result/listResultCues";

const nothing = { bits: 0, data: 0, packKinds: 0, goalMet: false, hasMissionPrize: false };

it("plays one sound for each prize, in the order they appear", () => {
  const cues = listResultCues({
    won: true,
    bits: 250,
    data: 100,
    packKinds: 2,
    goalMet: true,
    hasMissionPrize: true,
  });
  expect(cues.map(({ kind }) => kind)).toEqual([
    "win",
    "impact",
    "memory",
    "memory",
    "draw",
    "draw",
    "success",
    "confirm",
  ]);
  expect(cues.flatMap(({ pulse }) => pulse ?? [])).toEqual([PadPulse.VICTORY.value, PadPulse.REWARD.value]);
  expect(cues.map(({ at }) => at)).toEqual([...cues.map(({ at }) => at)].sort((first, second) => first - second));
});

it("keeps a loss without a prize to one sound", () => {
  expect(listResultCues({ won: false, ...nothing })).toEqual([{ at: expect.any(Number), kind: "lose" }]);
});

it("does not drag on when many kinds of booster arrive", () => {
  const cues = listResultCues({ won: true, ...nothing, packKinds: 12 });
  expect(cues.filter(({ kind }) => kind === "draw")).toHaveLength(4);
});
