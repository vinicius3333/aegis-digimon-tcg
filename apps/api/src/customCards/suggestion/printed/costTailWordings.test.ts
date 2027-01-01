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

async function readActions(effectText: string): Promise<unknown> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  const [effect] = isComplete && script !== null ? ((JSON.parse(script) as ScriptPiece).effects ?? []) : [];
  return (effect as { actions?: unknown } | undefined)?.actions;
}

const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const named = { nameOrTrait: [{ match: "name", tokens: ["Harbormon"] }] };
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const payment = { optional: true, abortOnDecline: true };
const fromHand = { kind: "trash", target: { filter: { zone: "hand", controller: "mine" }, count: 1 } };
const paidCount = { per: 1, usePaidCount: true };

describe("reading what follows a paid cost", () => {
  it.each<[string, object[]]>([
    [
      "You may unsuspend this Digimon by losing 2 memory.",
      [{ kind: "Unsuspend", target: self, cost: { kind: "payMemory", memory: 2 }, ...payment }],
    ],
    [
      "By suspending up to 3 of your Digimon, draw 1 card for each Digimon this effect suspended.",
      [{ kind: "Draw", scaling: paidCount, cost: { kind: "suspend", target: { count: 3, upTo: true } } }],
    ],
    [
      "By placing up to 3 of your Tamers with different colors under 1 of your [Harbormon] as its bottom digivolution cards, gain 1 memory for each placed card.",
      [
        {
          kind: "GainMemory",
          scaling: paidCount,
          cost: {
            kind: "place",
            target: { filter: { kind: ["Tamer"], differentColors: true }, count: 3, upTo: true },
            targetIsPermanent: true,
          },
        },
      ],
    ],
    [
      "By returning up to 3 [Harbor] trait cards from your hand to the bottom of your deck, draw 1 card for each card returned.",
      [
        { kind: "Return", target: { count: 3, upTo: true }, to: "deckBottom", trackCount: "returnedCount" },
        { kind: "Draw", scaling: { per: 1, unit: "namedCount", countSource: "returnedCount" } },
      ],
    ],
    [
      "By trashing 1 card in your hand, at the end of your opponent's turn, draw 2 cards.",
      [
        {
          kind: "DelayedEffect",
          trigger: "nextEndOfOpponentTurn",
          effect: { kind: "Draw", amount: 2 },
          cost: fromHand,
          ...payment,
        },
      ],
    ],
    [
      "By attacking with this Digimon, it gains <Piercing> and <Security Attack +1> for the turn.",
      [
        {
          kind: "GainKeyword",
          keywords: [{ keyword: "Piercing" }, { keyword: "SecurityAttack", amount: 1 }],
          target: self,
          cost: { kind: "attack" },
        },
      ],
    ],
    [
      "By trashing 1 card in your hand, delete 1 of your opponent's Digimon. When a card with [Harbormon] in its name is trashed by this effect, draw 2 cards.",
      [
        { kind: "Delete", cost: { ...fromHand, bindResultAs: "trashedCard" } },
        { kind: "Draw", amount: 2, condition: { kind: "bindingContains", ref: "trashedCard", filter: named } },
      ],
    ],
    [
      "By trashing 1 card in your hand, your opponent may delete 1 of their Digimon. If this effect didn't delete, draw 1 card.",
      [
        { kind: "CostGatedBlock", cost: fromHand, actions: [{ kind: "Delete", optional: true }], ...payment },
        { kind: "Draw", condition: { kind: "ifThisEffectDidNotDelete" } },
      ],
    ],
    [
      "By suspending 1 of your Tamers, your opponent trashes 1 card in their hand.",
      [{ kind: "CostGatedBlock", cost: { kind: "suspend" }, actions: [{ kind: "Trash", chooser: "opponent" }] }],
    ],
    [
      "Delete 1 of your opponent's level 4 or lower Digimon. By deleting 1 of your Digimon, delete 1 of your opponent's level 6 or lower Digimon instead.",
      [
        {
          kind: "Modal",
          choose: 1,
          options: [
            [{ kind: "Delete", target: { filter: { levelComparison: { value: 6 } } }, cost: { kind: "deleteOwn" } }],
            [{ kind: "Delete", target: { filter: { levelComparison: { value: 4 } } } }],
          ],
        },
      ],
    ],
    [
      "By suspending 1 of your other Digimon, delete 1 of your opponent's Digimon with as much or less DP as the suspended Digimon.",
      [
        {
          kind: "CostGatedBlock",
          cost: { kind: "suspend" },
          actions: [{ kind: "Delete", target: { filter: { dpLessOrEqualToSuspendedDigimon: true } } }],
        },
      ],
    ],
    [
      "You may digivolve 1 of your Digimon into a [Harbor] trait Digimon card in your hand for its digivolution cost. If you do, unsuspend that Digimon.",
      [
        { kind: "Digivolve", payCost: true, optional: true, bindResultAs: "digivolvedDigimon" },
        {
          kind: "Unsuspend",
          target: { filter: { boundRef: "digivolvedDigimon" } },
          condition: { kind: "ifThisEffectDigivolved" },
        },
      ],
    ],
    [
      "By trashing 1 card without [Harbormon] in its name in your hand, <Draw 1>.",
      [{ cost: { target: { filter: { excludeNames: ["Harbormon"] } } } }],
    ],
    [
      "By deleting this Digimon that has a digivolution card with [Harbor] in one of its traits, <Draw 1>.",
      [{ kind: "Draw", cost: { kind: "deleteOwn" }, condition: { kind: "selfDigivolutionStackMatchesFilter" } }],
    ],
    [
      "Reveal the top 3 cards of your deck. Add 1 red card with the [Harbor] trait or 1 card with [Harbormon] in its name among them to your hand, and trash 1 such card among them. Place the rest at the bottom of your deck in any order.",
      [
        {
          kind: "RevealAdd",
          add: [
            { filter: { or: [harbor, named] }, to: "hand" },
            { filter: { or: [harbor, named] }, to: "trash" },
          ],
        },
      ],
    ],
  ])("%s", async (wording, actions) => {
    expect(await readActions(`[When Attacking] ${wording}`)).toMatchObject(actions);
  });

  it("lets 'such' repeat the only look that the sentence states", async () => {
    const text =
      "[All Turns] When any of your [Harbormon] text Digimon are played, by placing 1 such card from your hand under this Tamer, <Draw 1>.";
    const look = { nameOrTrait: [{ match: "text", tokens: ["Harbormon"] }] };
    expect(await readActions(text)).toMatchObject([
      { kind: "SubTrigger", sourceFilter: look, actions: [{ cost: { kind: "place", target: { filter: look } } }] },
    ]);
  });

  it("leaves 'such' unread when the sentence states two looks", async () => {
    const text =
      "[All Turns] When any of your [Harbor] trait Digimon or purple Tamers are played, by placing 1 such card from your hand under this Tamer, <Draw 1>.";
    expect(await readActions(text)).toBeUndefined();
  });

  it.each([
    "By attacking with this Digimon, <Draw 1>.",
    "By deleting this Digimon, at the end of your opponent's turn, it gains <Rush>.",
    "Return 1 of your opponent's level 4 or lower Digimon to the hand. By trashing 1 card in your hand, return it to the bottom of the deck instead.",
    "By trashing 2 cards in your hand, delete 1 of your opponent's Digimon. When a card with [Harbormon] in its name is trashed by this effect, draw 2 cards.",
    "By trashing 1 card in your hand, 1 of your such Digimon gains <Rush> for the turn.",
    "By trashing 1 card in your hand, your opponent may delete 1 of their Digimon. If this effect didn't suspend, draw 1 card.",
  ])("leaves unread: %s", async (wording) => {
    expect(await readActions(`[When Attacking] ${wording}`)).toBeUndefined();
  });
});
