import { beforeAll, describe, expect, it, vi } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
});

async function readEffects(effectText: string): Promise<unknown[] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : undefined;
}

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const getExactName = (name: string) => ({ nameOrTrait: [{ tokens: [name], match: "nameExact" }] });
const returnFromTrash = (name: string) => ({
  kind: "return",
  target: { filter: { ...getExactName(name), zone: "trash" }, count: 1 },
  to: "deckBottom",
});
const offerDigiBurst = {
  kind: "trash",
  target: { filter: { zone: "digivolutionCards" }, count: 3, upTo: true, minimum: 1 },
};

describe("reading the last removal wordings", () => {
  it.each<[string, object[]]>([
    [
      "Delete 1 of your opponent's Digimon with as much or less DP as this Digimon with [Harbor] or [Lantern] in its name.",
      [
        {
          kind: "Delete",
          target: { filter: { ...opponentDigimon, dp: { op: "lte", relativeToSource: true } } },
          condition: { kind: "selfHasNameContaining", names: ["Harbor", "Lantern"] },
        },
      ],
    ],
    [
      "Delete 1 of your opponent's level 5 or higher Digimon and all of their level 3 or lower Digimon. For each Digimon deleted by this effect, <Recovery +1 (Deck)>.",
      [
        {
          kind: "Delete",
          target: { filter: { levelComparison: { op: "gte", value: 5 } }, count: 1 },
          additionalSimultaneousTargets: [{ filter: { levelComparison: { op: "lte", value: 3 } }, count: "all" }],
        },
        { kind: "SecurityManipulation", op: "addTop", amount: 1, scaling: { filter: { deletedByThisEffect: true } } },
      ],
    ],
    [
      "For each Tamer you have in play, delete 1 of your opponent's Digimon with the lowest level.",
      [
        {
          kind: "RepeatPerCount",
          countScaling: { per: 1, filter: { controller: "mine", kind: ["Tamer"] } },
          action: { kind: "Delete", target: { filter: { superlative: "lowestLevel" }, count: 1 } },
        },
      ],
    ],
    [
      "Place 1 of your opponent's Digimon with as high or lower a level as the number of cards in your or their security stack at the bottom of their security stack.",
      [
        {
          kind: "SecurityManipulation",
          op: "placeAsSecurity",
          source: { filter: { ...opponentDigimon, level: { lte: { kind: "chooseEitherSecurityCount" } } }, count: 1 },
          toTop: false,
        },
      ],
    ],
    [
      "Return 1 of your Digimon to its owner's hand to return 1 of your opponent's level 5 or lower Digimon to its owner's hand.",
      [
        { kind: "Return", target: { filter: ownDigimon }, to: "hand" },
        { kind: "Return", target: { filter: opponentDigimon }, condition: { kind: "ifThisEffectActed" } },
      ],
    ],
    [
      "By returning 1 [Harbormon], 1 [Lanternmon], and 1 [Tidemon] from your trash to the bottom of your deck in any order, <Draw 1>.",
      [
        {
          kind: "Draw",
          cost: {
            kind: "compound",
            costs: ["Harbormon", "Lanternmon", "Tidemon"].map(returnFromTrash),
            orderReturnedCards: true,
          },
          optional: true,
        },
      ],
    ],
    [
      "You may return up to 3 Digimon cards with [Harbor] in their names from your hand and/or trash to the top of your deck in any order.",
      [{ kind: "Return", target: { count: 3, upTo: true }, from: ["hand", "trash"], to: "deckTop", optional: true }],
    ],
    [
      "You may trash 1 card in your hand. If you trash a red card, delete 1 of your opponent's level 4 Digimon. If you trash a green card, suspend 1 of your opponent's Digimon.",
      [
        { kind: "Trash", optional: true, bindResultAs: "trashedCard" },
        { kind: "Delete", condition: { kind: "bindingContains", ref: "trashedCard", filter: { colors: ["Red"] } } },
        { kind: "Suspend", condition: { kind: "bindingContains", ref: "trashedCard", filter: { colors: ["Green"] } } },
      ],
    ],
    [
      "Suspend 1 of your opponent's Digimon and 1 of their Tamers. They can't unsuspend until the end of their turn.",
      [
        { kind: "Suspend", target: { filter: opponentDigimon } },
        { kind: "Restrict", target: { sameTarget: true }, restriction: "unsuspend" },
        { kind: "Suspend", target: { filter: { controller: "opponent", kind: ["Tamer"] } } },
        { kind: "Restrict", target: { sameTarget: true }, restriction: "unsuspend" },
      ],
    ],
    [
      "1 of your opponent's Digimon on the field gets -4000 DP until their turn ends.",
      [
        {
          kind: "ModifyDP",
          target: { filter: { ...opponentDigimon, zone: ["battleArea", "breeding"] } },
          amount: -4000,
        },
      ],
    ],
    [
      "You may place 1 blue card from your hand at the bottom of this Digimon's digivolution cards to prevent effects from deleting it or reducing its DP until the end of your opponent's next turn.",
      [
        {
          kind: "CostGatedBlock",
          cost: { kind: "place", target: { from: ["hand"] }, destination: "digivolutionStack" },
          actions: [
            { kind: "Restrict", target: self, restriction: "beDeleted", byEffectsOnly: true },
            { kind: "Restrict", target: self, restriction: "dpImmune" },
          ],
        },
      ],
    ],
    [
      "You may play 1 level 3 Digimon card from your hand without paying its cost. If you have 4 or more Tamers, you may play 1 [Harbormon] from your trash without paying its cost instead.",
      [
        {
          kind: "Modal",
          choose: 1,
          optional: true,
          options: [[{ kind: "PlayWithoutCost", from: ["hand"] }], [{ kind: "PlayWithoutCost", from: ["trash"] }]],
          optionConditions: [null, { kind: "youHave", count: 4 }],
        },
      ],
    ],
    [
      "You may use 1 Option card with [Harbor] in its name from your hand without paying its memory cost. Place the option card used with this effect on top of your security stack face down instead of placing it in your trash.",
      [
        { kind: "UseOptionWithoutCost", optional: true },
        {
          kind: "SecurityManipulation",
          op: "placeAsSecurity",
          source: "lastOptionUsed",
          faceUp: false,
          condition: { kind: "ifThisEffectUsed" },
        },
      ],
    ],
  ])("reads: %s", async (sentence, actions) => {
    expect(await readEffects(`[On Play] ${sentence}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });

  it.each(["card's effect", "effect"])("counts the cards trashed by the Digi-Burst of this %s", async (source) => {
    const sentence = `1 of your opponent's Digimon gets -2000 DP for the turn for each card trashed by this ${source}.`;
    expect(await readEffects(`[Main] [Once Per Turn] <Digi-Burst up to 3>・${sentence}`)).toMatchObject([
      {
        trigger: "Main",
        frequency: "OncePerTurn",
        keywords: [{ keyword: "DigiBurst", amount: 3 }],
        actions: [{ kind: "ModifyDP", amount: -2000, scaling: { usePaidCount: true }, cost: offerDigiBurst }],
      },
    ]);
  });

  it.each(["", " (1 of your specified Digimon and 1 specified card in hand may DNA digivolve into this card.)"])(
    "reads <Blast DNA Digivolve> with this reminder:%s",
    async (reminder) => {
      expect(
        await readEffects(`[Hand] [Counter] <Blast DNA Digivolve ([Harbormon] + [Lanternmon])>${reminder}`),
      ).toMatchObject([{ trigger: "Counter", isFromHand: true, keywords: [{ keyword: "BlastDNADigivolve" }] }]);
    },
  );
});

describe("refusing removal wordings that are not clear", () => {
  it.each([
    "[On Play] Delete 1 of your opponent's Digimon with as high or greater a level as the number of cards in your or their security stack.",
    "[On Play] By returning 1 [Harbormon], 1 [Harbormon], and 1 [Tidemon] from your trash to the bottom of your deck in any order, <Draw 1>.",
    "[On Play] By trashing up to 3 cards in your hand, <Draw 1>. Then, 1 of your opponent's Digimon gets -2000 DP for the turn for each card trashed by this effect.",
    "[Main] <Digi-Burst up to 3>・<Draw 1>. Then, 1 of your opponent's Digimon gets -2000 DP for the turn for each card trashed by this card's effect.",
    "[On Play] Place the used Option card on top of your security stack.",
    "[On Play] Activate 1 of that Digimon's [When Digivolving] effects.",
    "[On Play] By suspending this Tamer and return 1 card from your hand to your deck, <Draw 1>.",
    "[On Play] Return 1 Option card with [Harbor] from your trash to your hand.",
    "[On Play] Reveal 3 cards from the top of your deck. You may digivolve 1 blue level 5 Digimon card among them onto the attacking Digimon without paying its memory cost. Place the remaining cards at the bottom of your deck in any order.",
  ])("leaves unread: %s", async (effectText) => {
    expect(await readEffects(effectText)).toBeUndefined();
  });
});
