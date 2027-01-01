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

async function readEffects(effectText: string): Promise<ScriptPiece["effects"] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : undefined;
}

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const chosen = { kind: "SelectBind", target: { filter: opponentDigimon, count: 1, bindAs: "chosenDigimon" } };
const ownLook = { kind: "SelectBind", target: { ...self, bindAs: "thisDigimon" } };
const deletedStack = (filter: object) => [
  { trigger: "OnDeletion", actions: [{ ...draw, condition: { kind: "selfDigivolutionStackHasTrait", filter } }] },
];

describe("reading removal wordings of players", () => {
  it.each<[string, object[]]>([
    [
      "Suspend all Digimon except this one.",
      [
        {
          kind: "Suspend",
          target: { filter: { kind: ["Digimon"], controller: "any", excludeSelf: true }, count: "all" },
        },
      ],
    ],
    [
      "<De-Digivolve 1> up to 2 of your opponent's Digimon.",
      [{ kind: "DeDigivolve", amount: 1, target: { filter: opponentDigimon, count: 2, upTo: true } }],
    ],
    [
      "Delete up to 8000 DP's total worth of your opponent's Digimon.",
      [{ kind: "Delete", target: { filter: opponentDigimon, count: "all", totalDpCap: 8000 } }],
    ],
    [
      "Delete any number of your opponent's Digimon with a total DP of 10000 or less.",
      [{ kind: "Delete", target: { filter: opponentDigimon, count: "all", totalDpCap: 10000 } }],
    ],
    [
      "Delete one enemy Digimon with 5000 DP or less.",
      [{ kind: "Delete", target: { filter: { ...opponentDigimon, dp: { op: "lte", value: 5000 } }, count: 1 } }],
    ],
    [
      "Delete 1 of your opponent's Digimon. If you can't, gain 2 memory.",
      [{ kind: "Delete" }, { kind: "GainMemory", amount: 2, condition: { kind: "ifThisEffectDidNotDelete" } }],
    ],
    [
      "Delete 1 of your opponent's Digimon with 6000 DP or less. If this Digimon has 12000 DP or more, delete 2 instead.",
      [
        {
          kind: "Delete",
          target: { count: 1, countModifier: { amount: 1, condition: { kind: "selfDpAtLeast", value: 12000 } } },
        },
      ],
    ],
    [
      "Delete 1 of your opponent's Digimon with the same level as this Digimon.",
      [
        ownLook,
        {
          kind: "Delete",
          target: { filter: { relativeTo: { attr: "level", op: "eq", selectionRef: "thisDigimon" } } },
        },
      ],
    ],
    [
      "By returning 1 Digimon card from your trash to the bottom of the deck, delete 1 of your opponent's Digimon with a level less than or equal to that card.",
      [
        {
          kind: "Delete",
          target: { filter: { ...opponentDigimon, levelLte: "movedCard" } },
          cost: { kind: "return", to: "deckBottom", storeAs: "movedCard" },
          optional: true,
        },
      ],
    ],
    [
      "Return 1 of your opponent's level 3 Digimon and 1 of your opponent's level 4 Digimon to the hand.",
      [
        { kind: "Return", target: { filter: { ...opponentDigimon, levels: [3] }, count: 1 }, to: "hand" },
        { kind: "Return", target: { filter: { ...opponentDigimon, levels: [4] }, count: 1 }, to: "hand" },
      ],
    ],
    [
      "Choose 1 of your opponent's Digimon. Return all of your opponent's Digimon with the same name as the chosen Digimon to the hand.",
      [
        chosen,
        { kind: "Return", target: { filter: { sameNameAsSelection: "chosenDigimon" }, count: "all" }, to: "hand" },
      ],
    ],
    [
      "Your opponent chooses 1 of their Digimon. Return it to the hand.",
      [
        { ...chosen, chooser: "opponent" },
        { kind: "Return", target: { fromSelectionRef: "chosenDigimon" }, to: "hand" },
      ],
    ],
    [
      "Your opponent chooses 1 of their Digimon. Delete all of their other Digimon.",
      [
        { ...chosen, chooser: "opponent" },
        { kind: "Delete", target: { filter: { excludeSelectionRef: "chosenDigimon" }, count: "all" } },
      ],
    ],
    [
      "You may change the orientation of 1 of your opponent's Digimon.",
      [
        {
          kind: "Modal",
          choose: 1,
          optional: true,
          options: [
            [{ kind: "Suspend", target: { filter: { ...opponentDigimon, suspended: false } } }],
            [{ kind: "Unsuspend", target: { filter: { ...opponentDigimon, suspended: true } } }],
          ],
        },
      ],
    ],
    [
      "1 of your Digimon gains <Rush> for the turn and attacks a player.",
      [
        { kind: "GainKeyword", keyword: { keyword: "Rush" }, target: { filter: ownDigimon }, duration: "forTheTurn" },
        { kind: "Attack", target: { sameTarget: true }, mandatory: true, attackTargetScope: "player" },
      ],
    ],
  ])("%s", async (body, actions) => {
    expect(await readEffects(`[On Play] ${body}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });
});

describe("reading wordings about digivolution cards", () => {
  it.each<[string, object[]]>([
    [
      "Trash 1 digivolution card from the bottom of each of your opponent's Digimon.",
      [{ kind: "TrashDigivolution", target: { filter: opponentDigimon, count: "all" }, amount: 1, fromTop: false }],
    ],
    [
      "Choose 2 digivolution cards under 1 of your opponent's Digimon and trash them.",
      [{ kind: "TrashDigivolution", target: { filter: opponentDigimon, count: 1 }, amount: 2, choose: true }],
    ],
    [
      "Trash any 1 Option card from 1 of your opponent's Digimon's digivolution cards.",
      [
        {
          kind: "Trash",
          target: {
            filter: {
              controller: "opponent",
              zone: "digivolutionCards",
              kind: ["Option"],
              hostFilter: { kind: ["Digimon"] },
            },
            count: 1,
          },
        },
      ],
    ],
    [
      "Place 1 [Harbormon] from your trash under 1 of your green Digimon as its bottom digivolution card.",
      [{ kind: "PlaceUnder", underFilter: { ...ownDigimon, colors: ["Green"] }, position: "bottom" }],
    ],
  ])("%s", async (body, actions) => {
    expect(await readEffects(`[On Play] ${body}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });

  it.each<[string, object]>([
    [
      "[On Deletion] If a card with the [Harbor] trait is in this Digimon's digivolution cards, <Draw 1>.",
      { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] },
    ],
    [
      "[On Deletion] If this Digimon had a red card in its digivolution cards, <Draw 1>.",
      { and: [{ colors: ["Red"] }] },
    ],
  ])("%s", async (text, filter) => {
    expect(await readEffects(text)).toMatchObject(deletedStack(filter));
  });
});

describe("reading an exception after the timing label", () => {
  it("[All Turns] All Digimon other than this Digimon don't unsuspend.", async () => {
    expect(await readEffects("[All Turns] All Digimon other than this Digimon don't unsuspend.")).toMatchObject([
      {
        trigger: "AllTurns",
        actions: [
          { kind: "Restrict", restriction: "unsuspend", target: { filter: { excludeSelf: true }, count: "all" } },
        ],
      },
    ]);
  });
});

describe("reading changes of color, name and DP and of the game state", () => {
  it.each<[string, object[]]>([
    [
      "1 of your opponent's Digimon's original DP becomes 3000 for the turn.",
      [{ kind: "SetBaseDP", target: { filter: opponentDigimon, count: 1 }, value: 3000, duration: "forTheTurn" }],
    ],
    [
      "1 of your Digimon is also treated as a red Digimon for the turn.",
      [
        {
          kind: "GrantStatic",
          grant: "color",
          tokens: ["Red"],
          target: { filter: ownDigimon },
          duration: "forTheTurn",
        },
      ],
    ],
    [
      "Change 1 of your opponent's Digimon into a white Digimon with 3000 DP and an original name of [Harbormon] until the end of their turn.",
      [
        {
          kind: "GrantStatic",
          target: { filter: opponentDigimon, count: 1 },
          grant: { dp: 3000, color: "white", originalName: "Harbormon" },
          duration: "untilOpponentTurnEnd",
        },
      ],
    ],
    ["Set the memory to 3 on your side.", [{ kind: "SetMemory", value: 3 }]],
    ["Set the memory to 1 on your opponent's side.", [{ kind: "SetMemory", value: 1, controller: "opponent" }]],
    ["You win the game.", [{ kind: "WinGame", winner: "controller" }]],
    ["Your opponent loses the game.", [{ kind: "WinGame", winner: "controller" }]],
  ])("%s", async (body, actions) => {
    expect(await readEffects(`[On Play] ${body}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });
});

describe("refusing removal wordings with no safe script", () => {
  it.each([
    "[On Play] Delete 1 of your opponent's Digimon with less DP than this Digimon.",
    "[On Play] Delete any number of your opponent's Digimon with a total level of 10 or less.",
    "[On Play] Delete all of your opponent's Digimon other than the chosen Digimon.",
    "[On Play] Trash any 2 Option cards from 1 of your opponent's Digimon's digivolution cards.",
    "[On Play] Return 1 of your opponent's Digimon to the hand. Trash all of its digivolution cards.",
    "[On Play] Your opponent deletes their Digimon until they have 1 Digimon left.",
    "[On Play] 1 of your opponent's Digimon becomes level 3 for the turn.",
    "[On Play] This Digimon gains the [Harbor] trait for the turn.",
    "[On Play] This Digimon's original DP becomes 12000.",
    "[On Play] End the turn.",
    "[On Play] You lose the game.",
    "[On Play] Swap this Digimon's DP with 1 of your opponent's Digimon until the end of the turn.",
    "[On Deletion] Set your memory to 3.",
    "[Security] Set your memory to 3.",
    "[On Deletion] If this Digimon has no [Harbor] trait card in its digivolution cards, <Draw 1>.",
  ])("%s", async (text) => {
    expect(await readEffects(text)).toBeUndefined();
  });
});
