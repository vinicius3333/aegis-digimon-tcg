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
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const ownStack = { zone: "digivolutionCards", hostFilter: { isSelfRef: true } };
const paidHost = { fromSelectionRef: "costHost" };

describe("reading what a player pays", () => {
  it.each<[string, object]>([
    [
      "trashing the bottom 2 digivolution cards of this Digimon",
      {
        kind: "trash",
        target: { filter: { isSelfRef: true, zone: "digivolutionCards", position: "bottom" }, count: 2 },
      },
    ],
    ["deleting this Digimon", { kind: "deleteOwn", target: self }],
    ["paying 2 memory", { kind: "payMemory", memory: 2 }],
    [
      "trashing your bottom security card",
      { kind: "trash", target: { filter: { zone: "security", position: "bottom" } } },
    ],
    ["adding your top security card to your hand", { kind: "securityToHand", count: 1 }],
    [
      "returning 1 [Harbor] trait card from this Digimon's digivolution cards to the hand",
      { kind: "return", target: { filter: { ...harbor, ...ownStack }, count: 1 }, to: "hand" },
    ],
    [
      "placing 1 [Harbor] trait card from your hand under one of your Tamers",
      { kind: "place", target: { filter: harbor, from: ["hand"] }, host: { filter: { kind: ["Tamer"] } } },
    ],
    [
      "placing this Digimon's top stacked card as its bottom digivolution card",
      { kind: "placeOwnTopAtStackBottom", target: self },
    ],
    [
      "suspending this Digimon and 1 of your Tamers",
      {
        kind: "compound",
        costs: [
          { kind: "suspend", target: self },
          { kind: "suspend", target: { count: 1 } },
        ],
      },
    ],
  ])("By %s", async (wording, cost) => {
    const raw = `By ${wording}`;
    expect(await readActions(`[When Attacking] ${raw}, <Draw 1>.`)).toMatchObject([
      { kind: "Draw", amount: 1, cost: { ...cost, raw }, optional: true, abortOnDecline: true },
    ]);
  });

  it.each<[string, object[]]>([
    [
      "By trashing 1 digivolution card of 1 of your Digimon, that Digimon gets +2000 DP for the turn.",
      [
        {
          kind: "ModifyDP",
          target: paidHost,
          cost: { target: { filter: { sameHost: true } }, bindHostAs: "costHost" },
        },
      ],
    ],
    [
      "By trashing up to 3 cards in your hand, <Draw 1> for each card trashed.",
      [
        {
          kind: "Draw",
          cost: { target: { count: 3, upTo: true } },
          scaling: { per: 1, unit: "cards", usePaidCount: true },
        },
      ],
    ],
    [
      "By deleting this Digimon or returning 1 [Harbor] trait card from your trash to the bottom of the deck, <Draw 2>.",
      [
        {
          kind: "Modal",
          choose: 1,
          labels: [
            "Deleting this Digimon",
            "Returning 1 [Harbor] trait card from your trash to the bottom of the deck",
          ],
          options: [[{ kind: "Draw", cost: { kind: "deleteOwn" } }], [{ kind: "Draw", cost: { kind: "return" } }]],
        },
      ],
    ],
    [
      "By playing 1 [Harbor] trait Digimon card from your trash without paying the cost, <Draw 1>.",
      [
        { kind: "PlayWithoutCost", from: ["trash"], optional: true, abortOnDecline: true },
        { kind: "Draw", condition: { kind: "ifThisEffectActed" } },
      ],
    ],
  ])("%s", async (wording, actions) => {
    expect(await readActions(`[When Attacking] ${wording}`)).toMatchObject(actions);
  });

  it("gives the player the two costs that keep a card in play", async () => {
    const text =
      "[All Turns] When this Digimon would leave the battle area, by trashing 1 card in your hand or trashing your top security card, it doesn't leave.";
    expect(await readActions(text)).toMatchObject([
      { kind: "Replacement", actions: [{ kind: "Prevent", costOptions: [{ kind: "trash" }, { kind: "trash" }] }] },
    ]);
  });

  it.each([
    "By trashing the top 2 digivolution cards of this Digimon, <Draw 1>.",
    "By suspending this Digimon and 1 of your Digimon, <Draw 1>.",
    "By placing the top card of your security stack as this Digimon's bottom digivolution card, <Draw 1>.",
    "By trashing 1 [Harbor] trait card or the [Reef] from your hand, <Draw 1>.",
    "By trashing 1 card of the same level in your hand, <Draw 1>.",
    "By deleting this Digimon or singing, <Draw 1>.",
    "By trashing 1 card in your hand and singing, <Draw 1>.",
  ])("leaves unread: %s", async (wording) => {
    expect(await readActions(`[When Attacking] ${wording}`)).toBeUndefined();
  });
});

describe("reading actions that are paid as a block", () => {
  it.each([
    ["1 of your Digimon may app fuse into a Digimon card in the hand", "AppFuse"],
    ["1 of your Digimon may battle 1 of your opponent's Digimon", "Battle"],
    ["you may hatch in your breeding area", "Hatch"],
    ["<Mind Link> with 1 of your Digimon", "MindLink"],
    ["set your memory to 3", "SetMemory"],
  ])("by suspending this Tamer, %s", async (paid, kind) => {
    expect(await readActions(`[On Play] By suspending this Tamer, ${paid}.`)).toMatchObject([
      { kind: "CostGatedBlock", cost: { kind: "suspend", target: self }, actions: [{ kind }] },
    ]);
  });

  it.each([
    ["1 of your Digimon may app fuse into a Digimon card in the trash", "AppFuse"],
    ["<Mind Link> with 1 of your Digimon", "MindLink"],
  ])("if you have a Tamer, %s", async (held, kind) => {
    expect(await readActions(`[On Play] If you have a Tamer, ${held}.`)).toMatchObject([
      { kind: "ConditionalBranch", condition: { kind: "youHave" }, ifTrue: [{ kind }] },
    ]);
  });
});
