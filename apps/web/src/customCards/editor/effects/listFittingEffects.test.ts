import { getOfficialCustomScript } from "@aegis/shared/customCards/script/getOfficialCustomScript";
import type { CardEffect } from "@aegis/shared/effects/ir/card";
import { expect, it } from "vitest";
import { listFittingEffects } from "@/customCards/editor/effects/listFittingEffects";

it("offers an effect that the card prints in two boxes only once", () => {
  const effects = getOfficialCustomScript("BT14-073")?.effects ?? [];
  expect(effects.map(({ isInherited }) => isInherited)).toEqual([undefined, true]);
  const sentence = "[Your Turn] Gain 1 memory.";
  expect([...listFittingEffects({ effects, isDual: false, section: "effect", sentence }).keys()]).toEqual([0]);
});

it("offers the effect of an Option card to the Option side of a dual card", () => {
  const draw: CardEffect = { trigger: "Main", actions: [{ kind: "Draw", controller: "mine", amount: 1 }] };
  const target = { effects: [draw], section: "option", sentence: "[Main] Draw 1." } as const;
  expect([...listFittingEffects({ ...target, isDual: true }).values()]).toEqual([draw]);
  expect(listFittingEffects({ ...target, isDual: false }).size).toBe(0);
});
