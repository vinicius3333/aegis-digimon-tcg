import { requireCardDefinition } from "@aegis/shared/cards/registry";
import { getOfficialCustomScript } from "@aegis/shared/customCards/script/getOfficialCustomScript";
import { expect, it } from "vitest";
import { groupEffectsBySentence } from "@/customCards/editor/effects/groupEffectsBySentence";

function groupOfficialEffects(cardId: string) {
  const effects = getOfficialCustomScript(cardId)?.effects ?? [];
  const effectIndexes = effects.flatMap(({ trigger }, index) => (trigger === "Security" ? [] : [index]));
  return groupEffectsBySentence({ card: requireCardDefinition(cardId), effects, effectIndexes });
}

it("gives each effect the sentence that the card prints for it", () => {
  const groups = groupOfficialEffects("BT23-081");
  expect(groups.map(({ effectIndexes }) => effectIndexes)).toEqual([[0], [1], [2]]);
  expect(groups.map(({ sentence }) => /^\[[^\]]+\]/.exec(sentence ?? "")?.[0])).toEqual([
    "[Start of Your Main Phase]",
    "[On Play]",
    "[All Turns]",
  ]);
});

it("keeps a main effect and an inherited effect with the same sentence apart", () => {
  const groups = groupOfficialEffects("BT14-073");
  expect(groups.map(({ effectIndexes }) => effectIndexes)).toEqual([[0], [1]]);
});

it("keeps the effects of one sentence with two timings together", () => {
  const effects = [
    { trigger: "OnPlay", actions: [{ kind: "Draw", controller: "mine", amount: 1 }] },
    { trigger: "WhenDigivolving", actions: [{ kind: "Draw", controller: "mine", amount: 1 }] },
    { trigger: "Static", keywords: [{ keyword: "Blocker" }], actions: [] },
  ] as const;
  const effectText = "＜Blocker＞ [On Play] [When Digivolving] Draw 1.";
  const card = { ...requireCardDefinition("BT23-081"), effectText };
  expect(
    groupEffectsBySentence({ card, effects: structuredClone([...effects]) as never, effectIndexes: [0, 1, 2] }),
  ).toEqual([
    { sentence: "[On Play] [When Digivolving] Draw 1.", effectIndexes: [0, 1] },
    { sentence: undefined, effectIndexes: [2] },
  ]);
});
