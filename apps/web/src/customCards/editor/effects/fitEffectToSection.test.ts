import type { CardEffect } from "@aegis/shared/effects/ir/card";
import { expect, it } from "vitest";
import { fitEffectToSection } from "@/customCards/editor/effects/fitEffectToSection";

const draw: CardEffect = { trigger: "OnPlay", actions: [{ kind: "Draw", controller: "mine", amount: 1 }] };
const sentence = "[On Play] Draw 1.";

it.each([
  ["keeps an effect of the same section", draw, "effect", draw],
  ["marks a main effect as inherited", draw, "inherited", { ...draw, isInherited: true }],
  ["moves an inherited effect to the main text", { ...draw, isInherited: true }, "effect", draw],
  ["moves an inherited effect to the link text", { ...draw, isInherited: true }, "link", { ...draw, isLinked: true }],
  ["does not move an effect that works from the trash", { ...draw, isFromTrash: true }, "inherited", undefined],
  ["does not move a main effect to the security text", draw, "security", undefined],
] as const)("%s", (_, effect, section, expected) => {
  expect(fitEffectToSection({ effect, isDual: false, section, sentence })).toEqual(expected);
});

it("keeps a security effect out of a sentence that is not a security effect", () => {
  const effect: CardEffect = { ...draw, trigger: "Security", isSecurity: true };
  expect(fitEffectToSection({ effect, isDual: false, section: "effect", sentence })).toBeUndefined();
  expect(fitEffectToSection({ effect, isDual: false, section: "effect", sentence: "[Security] Draw 1." })).toBe(effect);
});
