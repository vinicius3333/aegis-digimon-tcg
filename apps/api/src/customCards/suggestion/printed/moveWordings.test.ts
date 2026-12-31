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
const opponentTamers = { controller: "opponent", kind: ["Tamer"] };
const getExactName = (name: string) => ({ nameOrTrait: [{ tokens: [name], match: "nameExact" }] });

describe("reading how players write card moves", () => {
  it.each<[string, object[]]>([
    [
      "Delete this Digimon and 1 of your opponent's Digimon.",
      [{ kind: "Delete", target: self, additionalSimultaneousTargets: [{ filter: opponentDigimon, count: 1 }] }],
    ],
    [
      "Delete 1 of your opponent's Tamers or level 6 or lower Digimon.",
      [
        {
          kind: "Delete",
          target: {
            filter: { or: [{ kind: ["Tamer"] }, { kind: ["Digimon"], levelComparison: { op: "lte", value: 6 } }] },
          },
        },
      ],
    ],
    [
      "Choose any number of your opponent's Digimon whose total DP adds up to 8000 or less and delete them.",
      [{ kind: "Delete", target: { filter: opponentDigimon, count: "all", totalDpCap: 8000 } }],
    ],
    [
      "Choose 1 of each player's Digimon and delete all other Digimon.",
      [
        { kind: "SelectBind", target: { filter: ownDigimon, bindAs: "yourSpared" } },
        { kind: "SelectBind", target: { filter: opponentDigimon, bindAs: "theirSpared" } },
        { kind: "Delete", target: { filter: { excludeSelectionRef: ["yourSpared", "theirSpared"] }, count: "all" } },
      ],
    ],
    [
      "Choose any number of your opponent's Digimon so that their play cost total is up to 8 and return them to the hand.",
      [{ kind: "Return", target: { filter: opponentDigimon, totalPlayCostBudget: 8, minimum: 1 }, to: "hand" }],
    ],
    [
      "Return up to 3 cards from your trash to the bottom of the deck in any order.",
      [{ kind: "Return", target: { filter: { zone: "trash" }, count: 3, upTo: true, minimum: 1 }, to: "deckBottom" }],
    ],
    [
      "You may return 1 Tamer card and 1 [Harbor] trait Digimon card from your trash to the hand.",
      [{ kind: "Modal", choose: 1, optional: true, options: [[{ kind: "Return" }, { kind: "Return" }]] }],
    ],
    [
      "<De-Digivolve 1> 1 of your opponent's Digimon. Then, return it to the bottom of the deck.",
      [{ kind: "DeDigivolve" }, { kind: "Return", target: { sameTarget: true }, to: "deckBottom" }],
    ],
    [
      "Look at your opponent's hand. Then, trash 1 Digimon card from it.",
      [{ kind: "Trash", target: { filter: { ...opponentDigimon, zone: "hand" }, count: 1 }, revealHand: true }],
    ],
    [
      "Both players trash cards from their hands until they have 3 left.",
      [
        { kind: "Trash", target: { filter: { controller: "mine" }, untilHandSize: 3 } },
        { kind: "Trash", target: { filter: { controller: "opponent" }, untilHandSize: 3 }, chooser: "opponent" },
      ],
    ],
    [
      "Trash all of your opponent's security cards.",
      [{ kind: "SecurityManipulation", op: "trashTop", controller: "opponent", leaveCount: 0 }],
    ],
    ["Draw until you have 5 cards in your hand.", [{ kind: "Draw", controller: "mine", untilHandSize: 5 }]],
    [
      "Place 1 of your opponent's Digimon face up at the bottom of their security stack.",
      [{ kind: "SecurityManipulation", op: "placeAsSecurity", controller: "opponent", toTop: false, faceUp: true }],
    ],
    [
      "Place 1 Option card from your trash in the battle area.",
      [{ kind: "PlaceInBattleAreaSelf", target: { filter: { kind: ["Option"] }, from: ["trash"] } }],
    ],
    [
      "Place 1 [Harbormon] from your hand under 1 of your Digimon without [Harbormon] in its digivolution cards.",
      [
        {
          kind: "PlaceUnder",
          target: { filter: getExactName("Harbormon"), from: ["hand"] },
          underFilter: {
            ...ownDigimon,
            digivolutionStackNameOrTrait: [{ ...getExactName("Harbormon").nameOrTrait[0], negate: true }],
          },
        },
      ],
    ],
    [
      "Place 1 [Harbormon] and 1 [Jettymon] from your trash under 1 of your Tamers.",
      [
        { kind: "SelectBind", target: { filter: { kind: ["Tamer"] }, bindAs: "sharedHost" } },
        { kind: "PlaceUnder", target: { filter: getExactName("Harbormon") }, underSelectionRef: "sharedHost" },
        { kind: "PlaceUnder", target: { filter: getExactName("Jettymon") }, underSelectionRef: "sharedHost" },
      ],
    ],
    [
      "From this Digimon's digivolution cards, you may place up to 4 [Harbor] trait Digimon cards under 1 of your Tamers.",
      [
        {
          kind: "PlaceUnder",
          target: { filter: { hostFilter: { isSelfRef: true } }, count: 4, upTo: true, from: ["digivolutionCards"] },
          underFilter: { kind: ["Tamer"], controller: "mine" },
          optional: true,
        },
      ],
    ],
    [
      "You may move this Digimon to an empty space in your breeding area.",
      [{ kind: "MovePermanent", direction: "toBreeding", target: self, optional: true }],
    ],
    [
      "Suspend 1 of your opponent's Digimon, or 2 of your opponent's Digimon with 5000 DP or less.",
      [{ kind: "Modal", choose: 1, options: [[{ kind: "Suspend" }], [{ kind: "Suspend", target: { count: 2 } }]] }],
    ],
    [
      "Suspend 1 of your opponent's Digimon and 1 of their Tamers.",
      [
        { kind: "Suspend", target: { filter: opponentDigimon } },
        { kind: "Suspend", target: { filter: opponentTamers } },
      ],
    ],
    [
      "Unsuspend up to 2 of your Digimon.",
      [{ kind: "Unsuspend", target: { filter: ownDigimon, count: 2, upTo: true, minimum: 1 } }],
    ],
    [
      "This Digimon and 1 of your other Digimon may unsuspend.",
      [{ kind: "Modal", choose: 1, optional: true, options: [[{ kind: "Unsuspend" }, { kind: "Unsuspend" }]] }],
    ],
    [
      "This Digimon with [Harbor] in its name may unsuspend.",
      [{ kind: "Unsuspend", target: self, condition: { kind: "selfHasNameContaining", names: ["Harbor"] } }],
    ],
    [
      "This Digimon and 1 of your opponent's Digimon battle.",
      [{ kind: "Battle", attacker: self, target: { filter: opponentDigimon, count: 1 } }],
    ],
    [
      "Your opponent attacks with 1 of their Digimon.",
      [{ kind: "Attack", target: { filter: opponentDigimon, chooser: "opponent" }, mandatory: true }],
    ],
    [
      "Activate 1 [When Digivolving] effect of 1 Digimon card in this Digimon's digivolution cards as if it was this Digimon's effect.",
      [{ kind: "ActivateForeignEffect", zone: "digivolutionCards", fromTriggers: ["WhenDigivolving"], count: 1 }],
    ],
  ])("%s", async (body, actions) => {
    expect(await readEffects(`[On Play] ${body}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });

  it("reads 'set it to #' as the memory only when the number fits the memory gauge", async () => {
    const lead = "[Start of Your Turn] If you have 2 or less memory, set it to";
    expect(await readEffects(`${lead} 3.`)).toMatchObject([
      { actions: [{ kind: "SetMemory", value: 3, condition: { kind: "memoryAtMost", value: 2 } }] },
    ]);
    expect(await readEffects(`${lead} 5000.`)).toBeUndefined();
  });
});

describe("leaving a card move to its author when its rule is unclear", () => {
  it.each([
    "You may trash up to 3 cards from the top of your deck.",
    "Place 1 Digimon card from your trash in the battle area.",
    "Place 1 of your opponent's Digimon as the bottom digivolution card of 1 of your Digimon.",
    "Delete that Digimon.",
    "Return those Digimon to the hand.",
    "Choose any number of your opponent's Digimon and delete them.",
    "This Digimon and 1 of your Tamers battle.",
    "Your opponent attacks with 1 of your Digimon.",
    "Move 1 of your opponent's Digimon to the breeding area.",
  ])("%s", async (body) => {
    expect(await readEffects(`[On Play] ${body}`)).toBeUndefined();
  });
});
